from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime
import httpx
import validators
import tldextract
import Levenshtein
from urllib.parse import urlparse
import re
from bs4 import BeautifulSoup
import json

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI(title="نظام كشف التصيد الإلكتروني", description="نظام ذكي لحماية المستخدمين من مواقع التصيد")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Popular domains database for typosquatting detection
POPULAR_DOMAINS = [
    "google.com", "facebook.com", "youtube.com", "amazon.com", "twitter.com",
    "instagram.com", "linkedin.com", "netflix.com", "apple.com", "microsoft.com",
    "github.com", "stackoverflow.com", "reddit.com", "wikipedia.org", "yahoo.com",
    "gmail.com", "outlook.com", "hotmail.com", "paypal.com", "ebay.com",
    "whatsapp.com", "telegram.org", "zoom.us", "dropbox.com", "spotify.com",
    # Arabic sites
    "aljazeera.net", "alarabiya.net", "bbc.com", "cnn.com", "skynews.com"
]

# Phishing keywords in Arabic and English
PHISHING_KEYWORDS = [
    # English
    "urgent", "immediate", "verify account", "suspended", "click here", "winner",
    "congratulations", "free", "limited time", "act now", "confirm identity",
    "update payment", "security alert", "your account", "login", "password",
    # Arabic
    "عاجل", "فوري", "تأكيد الحساب", "معلق", "اضغط هنا", "فائز", "مبروك",
    "مجاني", "وقت محدود", "تصرف الآن", "تأكيد الهوية", "تحديث الدفع",
    "تنبيه أمني", "حسابك", "تسجيل دخول", "كلمة مرور", "انتهاء صلاحية"
]

# Define Models
class URLAnalysisRequest(BaseModel):
    url: str

class TyposquattingResult(BaseModel):
    is_suspicious: bool
    similar_domain: Optional[str] = None
    similarity_score: Optional[float] = None
    distance: Optional[int] = None

class ContentAnalysisResult(BaseModel):
    suspicious_keywords: List[str] = []
    suspicious_forms: List[str] = []
    suspicious_links: List[str] = []
    phishing_indicators: Dict[str, Any] = {}

class URLAnalysisResult(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    url: str
    is_safe: bool
    risk_score: int  # 0-100, 0 = safe, 100 = highly dangerous
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    typosquatting: TyposquattingResult
    content_analysis: Optional[ContentAnalysisResult] = None
    domain_info: Dict[str, Any] = {}
    warnings: List[str] = []
    analysis_time_ms: Optional[int] = None

class PhishingAlert(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    url: str
    alert_type: str
    severity: str  # "low", "medium", "high", "critical"
    description: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)

# Utility Functions
def extract_domain_info(url: str) -> Dict[str, Any]:
    """Extract domain information from URL"""
    try:
        parsed = urlparse(url)
        extracted = tldextract.extract(url)
        
        return {
            "domain": extracted.domain,
            "suffix": extracted.suffix,
            "subdomain": extracted.subdomain,
            "registered_domain": extracted.registered_domain,
            "scheme": parsed.scheme,
            "is_https": parsed.scheme == "https"
        }
    except Exception as e:
        return {"error": str(e)}

def check_typosquatting(domain: str) -> TyposquattingResult:
    """Check if domain is potentially typosquatting popular domains"""
    domain = domain.lower()
    
    min_distance = float('inf')
    similar_domain = None
    
    for popular_domain in POPULAR_DOMAINS:
        distance = Levenshtein.distance(domain, popular_domain)
        # Calculate similarity score
        max_length = max(len(domain), len(popular_domain))
        similarity = 1 - (distance / max_length)
        
        # If very similar but not exact match, it's suspicious
        if 0.7 <= similarity < 1.0 and distance < min_distance:
            min_distance = distance
            similar_domain = popular_domain
    
    is_suspicious = similar_domain is not None
    similarity_score = 1 - (min_distance / max(len(domain), len(similar_domain))) if similar_domain else 0
    
    return TyposquattingResult(
        is_suspicious=is_suspicious,
        similar_domain=similar_domain,
        similarity_score=similarity_score if is_suspicious else None,
        distance=int(min_distance) if is_suspicious else None
    )

async def analyze_page_content(url: str) -> ContentAnalysisResult:
    """Analyze webpage content for phishing indicators"""
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(url, follow_redirects=True)
            response.raise_for_status()
            
        soup = BeautifulSoup(response.text, 'html.parser')
        
        # Extract text content
        text_content = soup.get_text().lower()
        
        # Find suspicious keywords
        suspicious_keywords = []
        for keyword in PHISHING_KEYWORDS:
            if keyword.lower() in text_content:
                suspicious_keywords.append(keyword)
        
        # Find suspicious forms
        suspicious_forms = []
        forms = soup.find_all('form')
        for form in forms:
            inputs = form.find_all('input')
            input_types = [inp.get('type', 'text').lower() for inp in inputs]
            
            if 'password' in input_types:
                suspicious_forms.append("Login form detected")
            if any(inp_type in ['email', 'tel', 'number'] for inp_type in input_types):
                suspicious_forms.append("Personal information form detected")
        
        # Find suspicious links
        suspicious_links = []
        links = soup.find_all('a', href=True)
        for link in links:
            href = link['href']
            if href.startswith('http') and urlparse(href).netloc != urlparse(url).netloc:
                suspicious_links.append(href)
        
        # Calculate phishing indicators
        phishing_indicators = {
            "keyword_count": len(suspicious_keywords),
            "form_count": len(forms),
            "external_link_count": len(suspicious_links),
            "has_login_form": any("login" in form.lower() for form in suspicious_forms),
            "title_suspicious": any(keyword in soup.title.text.lower() if soup.title else "" for keyword in PHISHING_KEYWORDS[:10])
        }
        
        return ContentAnalysisResult(
            suspicious_keywords=suspicious_keywords[:10],  # Limit to 10
            suspicious_forms=suspicious_forms,
            suspicious_links=suspicious_links[:5],  # Limit to 5
            phishing_indicators=phishing_indicators
        )
        
    except Exception as e:
        return ContentAnalysisResult(
            phishing_indicators={"error": str(e)}
        )

def calculate_risk_score(typosquatting: TyposquattingResult, content: ContentAnalysisResult, domain_info: Dict) -> int:
    """Calculate overall risk score from 0-100"""
    score = 0
    
    # Typosquatting score (0-40 points)
    if typosquatting.is_suspicious:
        if typosquatting.similarity_score and typosquatting.similarity_score > 0.8:
            score += 40
        elif typosquatting.similarity_score and typosquatting.similarity_score > 0.7:
            score += 30
        else:
            score += 20
    
    # Content analysis score (0-40 points)
    if content.phishing_indicators:
        keyword_score = min(len(content.suspicious_keywords) * 5, 15)
        form_score = min(len(content.suspicious_forms) * 10, 20)
        link_score = min(len(content.suspicious_links) * 2, 5)
        score += keyword_score + form_score + link_score
    
    # Domain security score (0-20 points)
    if not domain_info.get("is_https", True):
        score += 15
    if "error" in domain_info:
        score += 10
    
    return min(score, 100)

# API Routes
@api_router.get("/")
async def root():
    return {"message": "نظام كشف التصيد الإلكتروني جاهز"}

@api_router.post("/analyze-url", response_model=URLAnalysisResult)
async def analyze_url(request: URLAnalysisRequest):
    """تحليل شامل للرابط للكشف عن التصيد الإلكتروني"""
    start_time = datetime.utcnow()
    
    url = request.url.strip()
    
    # Validate URL
    if not validators.url(url):
        raise HTTPException(status_code=400, detail="رابط غير صحيح")
    
    try:
        # Extract domain information
        domain_info = extract_domain_info(url)
        domain = domain_info.get("registered_domain", "")
        
        # Check typosquatting
        typosquatting = check_typosquatting(domain)
        
        # Analyze content
        content_analysis = await analyze_page_content(url)
        
        # Calculate risk score
        risk_score = calculate_risk_score(typosquatting, content_analysis, domain_info)
        
        # Determine if safe
        is_safe = risk_score < 30
        
        # Generate warnings
        warnings = []
        if typosquatting.is_suspicious:
            warnings.append(f"النطاق مشابه للموقع الشهير: {typosquatting.similar_domain}")
        if content_analysis.suspicious_keywords:
            warnings.append(f"تم العثور على {len(content_analysis.suspicious_keywords)} كلمة مشبوهة")
        if content_analysis.suspicious_forms:
            warnings.append("تم العثور على نماذج مشبوهة تطلب معلومات شخصية")
        if not domain_info.get("is_https", True):
            warnings.append("الموقع لا يستخدم اتصال آمن (HTTPS)")
        
        # Create analysis result
        analysis_result = URLAnalysisResult(
            url=url,
            is_safe=is_safe,
            risk_score=risk_score,
            typosquatting=typosquatting,
            content_analysis=content_analysis,
            domain_info=domain_info,
            warnings=warnings,
            analysis_time_ms=int((datetime.utcnow() - start_time).total_seconds() * 1000)
        )
        
        # Save to database
        await db.url_analyses.insert_one(analysis_result.dict())
        
        # Create alert if high risk
        if risk_score >= 70:
            alert = PhishingAlert(
                url=url,
                alert_type="high_risk_phishing",
                severity="high" if risk_score >= 80 else "medium",
                description=f"موقع مشبوه بدرجة خطورة {risk_score}%"
            )
            await db.phishing_alerts.insert_one(alert.dict())
        
        return analysis_result
        
    except Exception as e:
        logger.error(f"Error analyzing URL {url}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"خطأ في تحليل الرابط: {str(e)}")

@api_router.get("/recent-analyses", response_model=List[URLAnalysisResult])
async def get_recent_analyses(limit: int = 50):
    """جلب آخر التحاليل المحفوظة"""
    try:
        analyses = await db.url_analyses.find().sort("timestamp", -1).limit(limit).to_list(limit)
        return [URLAnalysisResult(**analysis) for analysis in analyses]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"خطأ في جلب البيانات: {str(e)}")

@api_router.get("/alerts", response_model=List[PhishingAlert])
async def get_phishing_alerts(limit: int = 20):
    """جلب تنبيهات التصيد الأخيرة"""
    try:
        alerts = await db.phishing_alerts.find().sort("timestamp", -1).limit(limit).to_list(limit)
        return [PhishingAlert(**alert) for alert in alerts]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"خطأ في جلب التنبيهات: {str(e)}")

@api_router.get("/stats")
async def get_statistics():
    """إحصائيات النظام"""
    try:
        total_analyses = await db.url_analyses.count_documents({})
        safe_urls = await db.url_analyses.count_documents({"is_safe": True})
        dangerous_urls = await db.url_analyses.count_documents({"is_safe": False})
        total_alerts = await db.phishing_alerts.count_documents({})
        
        # Recent activity (last 24 hours)
        yesterday = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
        recent_analyses = await db.url_analyses.count_documents({"timestamp": {"$gte": yesterday}})
        
        return {
            "total_analyses": total_analyses,
            "safe_urls": safe_urls,
            "dangerous_urls": dangerous_urls,
            "total_alerts": total_alerts,
            "recent_analyses_24h": recent_analyses,
            "safety_rate": round((safe_urls / total_analyses * 100) if total_analyses > 0 else 0, 2)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"خطأ في جلب الإحصائيات: {str(e)}")

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()