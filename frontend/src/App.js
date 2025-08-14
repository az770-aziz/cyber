import React, { useState, useEffect } from "react";
import "./App.css";
import axios from "axios";
import { Shield, AlertTriangle, CheckCircle, XCircle, Activity, TrendingUp, Eye, Clock } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const PhishingDetector = () => {
  const [url, setUrl] = useState("");
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState(null);
  const [recentAnalyses, setRecentAnalyses] = useState([]);
  const [alerts, setAlerts] = useState([]);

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

  const analyzeUrl = async () => {
    if (!url.trim()) return;
    
    setLoading(true);
    setAnalysis(null);
    
    try {
      const response = await axios.post(`${API}/analyze-url`, { url: url.trim() });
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
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Shield className="h-8 w-8 text-blue-600" />
              <h1 className="text-2xl font-bold text-gray-900">نظام كشف التصيد الإلكتروني</h1>
            </div>
            {stats && (
              <div className="flex items-center space-x-6 text-sm text-gray-600">
                <div className="flex items-center space-x-2">
                  <Activity className="h-4 w-4" />
                  <span>{stats.total_analyses} تحليل</span>
                </div>
                <div className="flex items-center space-x-2">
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
        <div className="bg-white rounded-xl shadow-sm border p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
            <Eye className="h-5 w-5 ml-2 text-blue-600" />
            فحص الرابط
          </h2>
          
          <div className="flex space-x-4">
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="أدخل الرابط المراد فحصه (مثال: https://example.com)"
              className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              dir="ltr"
            />
            <button
              onClick={analyzeUrl}
              disabled={loading || !url.trim()}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
            >
              {loading ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              ) : (
                <Shield className="h-4 w-4" />
              )}
              <span>{loading ? "جاري الفحص..." : "فحص"}</span>
            </button>
          </div>
        </div>

        {/* Analysis Results */}
        {analysis && (
          <div className={`rounded-xl shadow-sm border p-6 mb-8 ${analysis.error ? 'bg-red-50 border-red-200' : getRiskBg(analysis.risk_score)}`}>
            {analysis.error ? (
              <div className="flex items-center space-x-3">
                <XCircle className="h-6 w-6 text-red-600" />
                <div>
                  <h3 className="text-lg font-semibold text-red-800">خطأ في التحليل</h3>
                  <p className="text-red-600">{analysis.message}</p>
                </div>
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center space-x-3">
                    {analysis.is_safe ? (
                      <CheckCircle className="h-8 w-8 text-green-600" />
                    ) : (
                      <AlertTriangle className="h-8 w-8 text-red-600" />
                    )}
                    <div>
                      <h3 className="text-xl font-bold text-gray-900">
                        {analysis.is_safe ? "الموقع آمن" : "موقع مشبوه"}
                      </h3>
                      <p className="text-sm text-gray-600 font-mono" dir="ltr">{analysis.url}</p>
                    </div>
                  </div>
                  <div className="text-center">
                    <div className={`text-3xl font-bold ${getRiskColor(analysis.risk_score)}`}>
                      {analysis.risk_score}%
                    </div>
                    <div className="text-sm text-gray-500">درجة الخطورة</div>
                  </div>
                </div>

                {/* Warnings */}
                {analysis.warnings && analysis.warnings.length > 0 && (
                  <div className="mb-6">
                    <h4 className="font-semibold text-gray-900 mb-2">التحذيرات:</h4>
                    <div className="space-y-2">
                      {analysis.warnings.map((warning, index) => (
                        <div key={index} className="flex items-start space-x-2 text-sm">
                          <AlertTriangle className="h-4 w-4 text-orange-500 mt-0.5" />
                          <span className="text-gray-700">{warning}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Analysis Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Typosquatting Analysis */}
                  <div className="bg-white/50 rounded-lg p-4">
                    <h4 className="font-semibold text-gray-900 mb-3">تحليل الأخطاء المطبعية</h4>
                    {analysis.typosquatting.is_suspicious ? (
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span>مشابه للموقع:</span>
                          <span className="font-mono">{analysis.typosquatting.similar_domain}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>درجة التشابه:</span>
                          <span className="text-orange-600 font-semibold">
                            {(analysis.typosquatting.similarity_score * 100).toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center space-x-2 text-sm text-green-600">
                        <CheckCircle className="h-4 w-4" />
                        <span>لا توجد مشاكل في النطاق</span>
                      </div>
                    )}
                  </div>

                  {/* Content Analysis */}
                  <div className="bg-white/50 rounded-lg p-4">
                    <h4 className="font-semibold text-gray-900 mb-3">تحليل المحتوى</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span>الكلمات المشبوهة:</span>
                        <span className={analysis.content_analysis?.suspicious_keywords?.length > 0 ? 'text-orange-600' : 'text-green-600'}>
                          {analysis.content_analysis?.suspicious_keywords?.length || 0}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>النماذج المشبوهة:</span>
                        <span className={analysis.content_analysis?.suspicious_forms?.length > 0 ? 'text-orange-600' : 'text-green-600'}>
                          {analysis.content_analysis?.suspicious_forms?.length || 0}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>الروابط الخارجية:</span>
                        <span>{analysis.content_analysis?.suspicious_links?.length || 0}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Analysis Time */}
                <div className="mt-4 text-xs text-gray-500 flex items-center">
                  <Clock className="h-3 w-3 ml-1" />
                  وقت التحليل: {analysis.analysis_time_ms} ملي ثانية
                </div>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Recent Analyses */}
          <div className="bg-white rounded-xl shadow-sm border p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">آخر التحاليل</h3>
            <div className="space-y-3">
              {recentAnalyses.slice(0, 5).map((item) => (
                <div key={item.id} className="flex items-center justify-between py-2 border-b last:border-b-0">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate" dir="ltr">{item.url}</p>
                    <p className="text-xs text-gray-500">
                      {new Date(item.timestamp).toLocaleString('ar-SA')}
                    </p>
                  </div>
                  <div className="flex items-center space-x-2">
                    {item.is_safe ? (
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-600" />
                    )}
                    <span className={`text-sm font-semibold ${getRiskColor(item.risk_score)}`}>
                      {item.risk_score}%
                    </span>
                  </div>
                </div>
              ))}
              {recentAnalyses.length === 0 && (
                <div className="text-center text-gray-500 py-4">
                  لا توجد تحاليل سابقة
                </div>
              )}
            </div>
          </div>

          {/* Security Alerts */}
          <div className="bg-white rounded-xl shadow-sm border p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">تنبيهات الأمان</h3>
            <div className="space-y-3">
              {alerts.map((alert) => (
                <div key={alert.id} className="flex items-start space-x-3 p-3 rounded-lg bg-gray-50">
                  <AlertTriangle className="h-5 w-5 text-orange-500 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 mb-1">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getSeverityColor(alert.severity)}`}>
                        {alert.severity === 'high' ? 'عالي' : alert.severity === 'medium' ? 'متوسط' : 'منخفض'}
                      </span>
                    </div>
                    <p className="text-sm text-gray-900">{alert.description}</p>
                    <p className="text-xs text-gray-500 font-mono" dir="ltr">{alert.url}</p>
                    <p className="text-xs text-gray-400 mt-1">
                      {new Date(alert.timestamp).toLocaleString('ar-SA')}
                    </p>
                  </div>
                </div>
              ))}
              {alerts.length === 0 && (
                <div className="text-center text-gray-500 py-4">
                  لا توجد تنبيهات
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Statistics */}
        {stats && (
          <div className="mt-8 bg-white rounded-xl shadow-sm border p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">إحصائيات النظام</h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{stats.total_analyses}</div>
                <div className="text-sm text-gray-600">إجمالي التحاليل</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{stats.safe_urls}</div>
                <div className="text-sm text-gray-600">مواقع آمنة</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-red-600">{stats.dangerous_urls}</div>
                <div className="text-sm text-gray-600">مواقع خطيرة</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">{stats.total_alerts}</div>
                <div className="text-sm text-gray-600">التنبيهات</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">{stats.recent_analyses_24h}</div>
                <div className="text-sm text-gray-600">آخر 24 ساعة</div>
              </div>
            </div>
          </div>
        )}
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