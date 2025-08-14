import React, { useState, useEffect } from "react";
import "./App.css";
import axios from "axios";
import { Shield, AlertTriangle, CheckCircle, XCircle, Activity, TrendingUp, Eye, Clock, Globe, Search } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const PhishingDetector = () => {
  const [url, setUrl] = useState("");
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState(null);
  const [recentAnalyses, setRecentAnalyses] = useState([]);
  const [alerts, setAlerts] = useState([]);

  // Test URLs for quick testing
  const testUrls = [
    "https://google.com",
    "https://gooogle.com", // typosquatting example
    "https://facebook.com",
    "https://paypal.com"
  ];

  // Fetch statistics on component mount
  useEffect(() => {
    fetchStats();
    fetchRecentAnalyses();
    fetchAlerts();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API}/stats`);
      setStats(response.data);
    } catch (error) {
      console.error("Error fetching stats:", error);
    }
  };

  const fetchRecentAnalyses = async () => {
    try {
      const response = await axios.get(`${API}/recent-analyses?limit=10`);
      setRecentAnalyses(response.data);
    } catch (error) {
      console.error("Error fetching recent analyses:", error);
    }
  };

  const fetchAlerts = async () => {
    try {
      const response = await axios.get(`${API}/alerts?limit=5`);
      setAlerts(response.data);
    } catch (error) {
      console.error("Error fetching alerts:", error);
    }
  };

  const analyzeUrl = async (urlToAnalyze = null) => {
    const targetUrl = urlToAnalyze || url.trim();
    if (!targetUrl) return;
    
    setLoading(true);
    setAnalysis(null);
    
    try {
      const response = await axios.post(`${API}/analyze-url`, { url: targetUrl });
      setAnalysis(response.data);
      
      // Refresh data after analysis
      fetchStats();
      fetchRecentAnalyses();
      if (response.data.risk_score >= 70) {
        fetchAlerts();
      }
    } catch (error) {
      console.error("Error analyzing URL:", error);
      setAnalysis({
        error: true,
        message: error.response?.data?.detail || "خطأ في تحليل الرابط"
      });
    } finally {
      setLoading(false);
    }
  };

  const getRiskColor = (riskScore) => {
    if (riskScore >= 70) return "text-red-600";
    if (riskScore >= 40) return "text-orange-500";
    if (riskScore >= 20) return "text-yellow-500";
    return "text-green-600";
  };

  const getRiskBg = (riskScore) => {
    if (riskScore >= 70) return "bg-red-50 border-red-200";
    if (riskScore >= 40) return "bg-orange-50 border-orange-200";
    if (riskScore >= 20) return "bg-yellow-50 border-yellow-200";
    return "bg-green-50 border-green-200";
  };

  const getSeverityColor = (severity) => {
    switch(severity) {
      case "high": return "text-red-600 bg-red-100";
      case "medium": return "text-orange-600 bg-orange-100";
      case "low": return "text-yellow-600 bg-yellow-100";
      default: return "text-gray-600 bg-gray-100";
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50" dir="rtl">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3 space-x-reverse">
              <Shield className="h-8 w-8 text-blue-600" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">نظام كشف التصيد الإلكتروني</h1>
                <p className="text-sm text-gray-600">حماية في الوقت الفعلي من المواقع المشبوهة</p>
              </div>
            </div>
            {stats && (
              <div className="flex items-center space-x-6 space-x-reverse text-sm text-gray-600">
                <div className="flex items-center space-x-2 space-x-reverse">
                  <Activity className="h-4 w-4" />
                  <span>{stats.total_analyses} تحليل</span>
                </div>
                <div className="flex items-center space-x-2 space-x-reverse">
                  <TrendingUp className="h-4 w-4" />
                  <span>{stats.safety_rate}% آمن</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* URL Analysis Section */}
        <div className="bg-white rounded-xl shadow-lg border p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
            <Eye className="h-5 w-5 ml-2 text-blue-600" />
            فحص الرابط للكشف عن التصيد
          </h2>
          
          <div className="flex flex-col space-y-4">
            <div className="flex space-x-4 space-x-reverse">
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="أدخل الرابط المراد فحصه (مثال: https://example.com)"
                className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                dir="ltr"
                onKeyPress={(e) => e.key === 'Enter' && analyzeUrl()}
              />
              <button
                onClick={() => analyzeUrl()}
                disabled={loading || !url.trim()}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 space-x-reverse transition-all"
              >
                {loading ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                ) : (
                  <Search className="h-4 w-4" />
                )}
                <span>{loading ? "جاري الفحص..." : "فحص الآن"}</span>
              </button>
            </div>

            {/* Quick Test URLs */}
            <div className="flex flex-wrap gap-2">
              <span className="text-sm text-gray-600 flex items-center">
                <Globe className="h-4 w-4 ml-1" />
                اختبار سريع:
              </span>
              {testUrls.map((testUrl, index) => (
                <button
                  key={index}
                  onClick={() => {
                    setUrl(testUrl);
                    analyzeUrl(testUrl);
                  }}
                  disabled={loading}
                  className="text-xs px-3 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-full transition-colors disabled:opacity-50"
                >
                  {testUrl.replace('https://', '')}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Analysis Results */}
        {analysis && (
          <div className={`rounded-xl shadow-lg border p-6 mb-8 ${analysis.error ? 'bg-red-50 border-red-200' : getRiskBg(analysis.risk_score)}`}>
            {analysis.error ? (
              <div className="flex items-center space-x-3 space-x-reverse">
                <XCircle className="h-6 w-6 text-red-600" />
                <div>
                  <h3 className="text-lg font-semibold text-red-800">خطأ في التحليل</h3>
                  <p className="text-red-600">{analysis.message}</p>
                </div>
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center space-x-3 space-x-reverse">
                    {analysis.is_safe ? (
                      <CheckCircle className="h-8 w-8 text-green-600" />
                    ) : (
                      <AlertTriangle className="h-8 w-8 text-red-600" />
                    )}
                    <div>
                      <h3 className="text-xl font-bold text-gray-900">
                        {analysis.is_safe ? "✅ الموقع آمن" : "⚠️ موقع مشبوه"}
                      </h3>
                      <p className="text-sm text-gray-600 font-mono break-all" dir="ltr">{analysis.url}</p>
                    </div>
                  </div>
                  <div className="text-center">
                    <div className={`text-4xl font-bold ${getRiskColor(analysis.risk_score)}`}>
                      {analysis.risk_score}%
                    </div>
                    <div className="text-sm text-gray-500">درجة الخطورة</div>
                  </div>
                </div>

                {/* Warnings */}
                {analysis.warnings && analysis.warnings.length > 0 && (
                  <div className="mb-6 bg-orange-50 border border-orange-200 rounded-lg p-4">
                    <h4 className="font-semibold text-orange-800 mb-2 flex items-center">
                      <AlertTriangle className="h-4 w-4 ml-1" />
                      تحذيرات مهمة:
                    </h4>
                    <div className="space-y-2">
                      {analysis.warnings.map((warning, index) => (
                        <div key={index} className="flex items-start space-x-2 space-x-reverse text-sm">
                          <div className="w-2 h-2 bg-orange-500 rounded-full mt-2"></div>
                          <span className="text-orange-700">{warning}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Analysis Details */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Typosquatting Analysis */}
                  <div className="bg-white/70 rounded-lg p-4 border">
                    <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                      <Globe className="h-4 w-4 ml-1 text-blue-600" />
                      تحليل الأخطاء المطبعية
                    </h4>
                    {analysis.typosquatting.is_suspicious ? (
                      <div className="space-y-3">
                        <div className="bg-orange-100 border border-orange-200 rounded p-3">
                          <div className="text-sm space-y-2">
                            <div className="flex justify-between">
                              <span>مشابه للموقع الشهير:</span>
                              <span className="font-mono font-semibold text-orange-700">{analysis.typosquatting.similar_domain}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>درجة التشابه:</span>
                              <span className="text-orange-600 font-bold">
                                {(analysis.typosquatting.similarity_score * 100).toFixed(1)}%
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span>المسافة النصية:</span>
                              <span className="text-orange-600 font-semibold">{analysis.typosquatting.distance}</span>
                            </div>
                          </div>
                        </div>
                        <div className="text-sm text-orange-700 bg-orange-50 p-2 rounded">
                          ⚠️ هذا النطاق مشبوه جداً ومن المحتمل أنه محاولة تصيد إلكتروني
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center space-x-2 space-x-reverse text-sm text-green-600 bg-green-50 p-3 rounded">
                        <CheckCircle className="h-4 w-4" />
                        <span>لا توجد مشاكل في النطاق - النطاق أصلي</span>
                      </div>
                    )}
                  </div>

                  {/* Content Analysis */}
                  <div className="bg-white/70 rounded-lg p-4 border">
                    <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                      <Search className="h-4 w-4 ml-1 text-purple-600" />
                      تحليل المحتوى
                    </h4>
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 gap-2 text-sm">
                        <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                          <span>الكلمات المشبوهة:</span>
                          <span className={`font-semibold px-2 py-1 rounded ${analysis.content_analysis?.suspicious_keywords?.length > 0 ? 'text-orange-600 bg-orange-100' : 'text-green-600 bg-green-100'}`}>
                            {analysis.content_analysis?.suspicious_keywords?.length || 0}
                          </span>
                        </div>
                        <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                          <span>النماذج المشبوهة:</span>
                          <span className={`font-semibold px-2 py-1 rounded ${analysis.content_analysis?.suspicious_forms?.length > 0 ? 'text-orange-600 bg-orange-100' : 'text-green-600 bg-green-100'}`}>
                            {analysis.content_analysis?.suspicious_forms?.length || 0}
                          </span>
                        </div>
                        <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                          <span>الروابط الخارجية:</span>
                          <span className="font-semibold px-2 py-1 rounded text-blue-600 bg-blue-100">
                            {analysis.content_analysis?.suspicious_links?.length || 0}
                          </span>
                        </div>
                      </div>

                      {/* Show suspicious keywords if any */}
                      {analysis.content_analysis?.suspicious_keywords?.length > 0 && (
                        <div className="bg-orange-50 border border-orange-200 rounded p-2">
                          <div className="text-xs text-orange-600 mb-1">كلمات مشبوهة تم اكتشافها:</div>
                          <div className="flex flex-wrap gap-1">
                            {analysis.content_analysis.suspicious_keywords.slice(0, 5).map((keyword, index) => (
                              <span key={index} className="text-xs bg-orange-100 text-orange-700 px-2 py-1 rounded">
                                {keyword}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Technical Details */}
                <div className="mt-6 bg-gray-50 rounded-lg p-4">
                  <h4 className="font-semibold text-gray-900 mb-3">التفاصيل التقنية</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <span className="text-gray-600">النطاق:</span>
                      <div className="font-mono text-gray-900">{analysis.domain_info.registered_domain}</div>
                    </div>
                    <div>
                      <span className="text-gray-600">البروتوكول:</span>
                      <div className={`font-semibold ${analysis.domain_info.is_https ? 'text-green-600' : 'text-red-600'}`}>
                        {analysis.domain_info.scheme?.toUpperCase()}
                        {analysis.domain_info.is_https ? ' 🔒' : ' ⚠️'}
                      </div>
                    </div>
                    <div>
                      <span className="text-gray-600">وقت التحليل:</span>
                      <div className="text-gray-900">{analysis.analysis_time_ms} مللي ثانية</div>
                    </div>
                    <div>
                      <span className="text-gray-600">التاريخ:</span>
                      <div className="text-gray-900">{new Date(analysis.timestamp).toLocaleString('ar-SA')}</div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Recent Analyses */}
          <div className="bg-white rounded-xl shadow-lg border p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <Clock className="h-5 w-5 ml-2 text-green-600" />
              آخر التحاليل
            </h3>
            <div className="space-y-3">
              {recentAnalyses.slice(0, 5).map((item) => (
                <div key={item.id} className="flex items-center justify-between py-3 px-2 border border-gray-100 rounded-lg hover:bg-gray-50 transition-colors">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate font-mono" dir="ltr">{item.url}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      {new Date(item.timestamp).toLocaleString('ar-SA')}
                    </p>
                  </div>
                  <div className="flex items-center space-x-3 space-x-reverse">
                    {item.is_safe ? (
                      <CheckCircle className="h-5 w-5 text-green-600" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-600" />
                    )}
                    <span className={`text-sm font-bold px-2 py-1 rounded ${getRiskColor(item.risk_score)} ${item.risk_score >= 40 ? 'bg-red-100' : item.risk_score >= 20 ? 'bg-yellow-100' : 'bg-green-100'}`}>
                      {item.risk_score}%
                    </span>
                  </div>
                </div>
              ))}
              {recentAnalyses.length === 0 && (
                <div className="text-center text-gray-500 py-8">
                  <Eye className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                  لا توجد تحاليل سابقة
                </div>
              )}
            </div>
          </div>

          {/* Security Alerts */}
          <div className="bg-white rounded-xl shadow-lg border p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <AlertTriangle className="h-5 w-5 ml-2 text-red-600" />
              تنبيهات الأمان
            </h3>
            <div className="space-y-3">
              {alerts.map((alert) => (
                <div key={alert.id} className="flex items-start space-x-3 space-x-reverse p-3 rounded-lg bg-red-50 border border-red-100">
                  <AlertTriangle className="h-5 w-5 text-red-500 mt-0.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 space-x-reverse mb-2">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getSeverityColor(alert.severity)}`}>
                        {alert.severity === 'high' ? '🔴 عالي' : alert.severity === 'medium' ? '🟡 متوسط' : '🟢 منخفض'}
                      </span>
                    </div>
                    <p className="text-sm text-gray-900 font-semibold">{alert.description}</p>
                    <p className="text-xs text-gray-500 font-mono break-all mt-1" dir="ltr">{alert.url}</p>
                    <p className="text-xs text-gray-400 mt-2">
                      {new Date(alert.timestamp).toLocaleString('ar-SA')}
                    </p>
                  </div>
                </div>
              ))}
              {alerts.length === 0 && (
                <div className="text-center text-gray-500 py-8">
                  <Shield className="h-8 w-8 mx-auto mb-2 text-green-400" />
                  <div className="text-green-600 font-semibold">لا توجد تنبيهات أمنية</div>
                  <div className="text-sm text-gray-500">النظام آمن حالياً</div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Statistics */}
        {stats && (
          <div className="mt-8 bg-white rounded-xl shadow-lg border p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <TrendingUp className="h-5 w-5 ml-2 text-blue-600" />
              إحصائيات النظام
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <div className="text-3xl font-bold text-blue-600">{stats.total_analyses}</div>
                <div className="text-sm text-gray-600">إجمالي التحاليل</div>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <div className="text-3xl font-bold text-green-600">{stats.safe_urls}</div>
                <div className="text-sm text-gray-600">مواقع آمنة</div>
              </div>
              <div className="text-center p-4 bg-red-50 rounded-lg">
                <div className="text-3xl font-bold text-red-600">{stats.dangerous_urls}</div>
                <div className="text-sm text-gray-600">مواقع خطيرة</div>
              </div>
              <div className="text-center p-4 bg-orange-50 rounded-lg">
                <div className="text-3xl font-bold text-orange-600">{stats.total_alerts}</div>
                <div className="text-sm text-gray-600">التنبيهات</div>
              </div>
              <div className="text-center p-4 bg-purple-50 rounded-lg">
                <div className="text-3xl font-bold text-purple-600">{stats.recent_analyses_24h}</div>
                <div className="text-sm text-gray-600">آخر 24 ساعة</div>
              </div>
            </div>
            
            {/* Safety Rate Progress Bar */}
            <div className="mt-6">
              <div className="flex justify-between text-sm text-gray-600 mb-2">
                <span>معدل الأمان</span>
                <span>{stats.safety_rate}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full transition-all duration-500 ${stats.safety_rate >= 70 ? 'bg-green-600' : stats.safety_rate >= 40 ? 'bg-yellow-500' : 'bg-red-500'}`}
                  style={{ width: `${stats.safety_rate}%` }}
                ></div>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="mt-8 text-center text-gray-500 text-sm">
          <p>🛡️ نظام حماية متقدم من التصيد الإلكتروني - يحلل الروابط ويكتشف المواقع المشبوهة في الوقت الفعلي</p>
        </div>
      </div>
    </div>
  );
};

function App() {
  return (
    <div className="App">
      <PhishingDetector />
    </div>
  );
}

export default App;