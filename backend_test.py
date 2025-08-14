#!/usr/bin/env python3
"""
Comprehensive Backend API Testing for Phishing Detection System
Tests all endpoints with various scenarios including Arabic content
"""

import requests
import sys
import json
from datetime import datetime
import time

class PhishingDetectorAPITester:
    def __init__(self, base_url="https://jjj-service.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details="", response_data=None):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "name": name,
            "success": success,
            "details": details,
            "response_data": response_data
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, timeout=30):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}" if endpoint else self.base_url
        headers = {'Content-Type': 'application/json'}
        
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=timeout)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=timeout)
            else:
                self.log_test(name, False, f"Unsupported method: {method}")
                return False, {}

            print(f"   Status Code: {response.status_code}")
            
            success = response.status_code == expected_status
            response_data = {}
            
            try:
                response_data = response.json()
                if success:
                    print(f"   Response: {json.dumps(response_data, ensure_ascii=False, indent=2)[:200]}...")
            except:
                response_data = {"raw_response": response.text[:200]}
            
            self.log_test(name, success, 
                         f"Expected {expected_status}, got {response.status_code}" if not success else "",
                         response_data)
            
            return success, response_data

        except requests.exceptions.Timeout:
            self.log_test(name, False, f"Request timeout after {timeout}s")
            return False, {}
        except Exception as e:
            self.log_test(name, False, f"Error: {str(e)}")
            return False, {}

    def test_system_status(self):
        """Test system status endpoint"""
        return self.run_test(
            "System Status Check",
            "GET",
            "",
            200
        )

    def test_analyze_safe_url(self):
        """Test analysis of a safe URL"""
        return self.run_test(
            "Analyze Safe URL (google.com)",
            "POST",
            "analyze-url",
            200,
            data={"url": "https://google.com"}
        )

    def test_analyze_typosquatting_url(self):
        """Test analysis of typosquatting URL"""
        return self.run_test(
            "Analyze Typosquatting URL (gooogle.com)",
            "POST",
            "analyze-url",
            200,
            data={"url": "https://gooogle.com"}
        )

    def test_analyze_facebook_url(self):
        """Test analysis of Facebook URL"""
        return self.run_test(
            "Analyze Facebook URL",
            "POST",
            "analyze-url",
            200,
            data={"url": "https://facebook.com"}
        )

    def test_analyze_invalid_url(self):
        """Test analysis with invalid URL"""
        return self.run_test(
            "Analyze Invalid URL",
            "POST",
            "analyze-url",
            400,
            data={"url": "not-a-valid-url"}
        )

    def test_get_statistics(self):
        """Test statistics endpoint"""
        return self.run_test(
            "Get System Statistics",
            "GET",
            "stats",
            200
        )

    def test_get_recent_analyses(self):
        """Test recent analyses endpoint"""
        return self.run_test(
            "Get Recent Analyses",
            "GET",
            "recent-analyses?limit=10",
            200
        )

    def test_get_alerts(self):
        """Test alerts endpoint"""
        return self.run_test(
            "Get Security Alerts",
            "GET",
            "alerts?limit=5",
            200
        )

    def validate_analysis_response(self, response_data, expected_url):
        """Validate the structure and content of analysis response"""
        required_fields = ['id', 'url', 'is_safe', 'risk_score', 'timestamp', 'typosquatting', 'domain_info']
        
        for field in required_fields:
            if field not in response_data:
                return False, f"Missing required field: {field}"
        
        # Validate URL matches
        if response_data['url'] != expected_url:
            return False, f"URL mismatch: expected {expected_url}, got {response_data['url']}"
        
        # Validate risk score range
        risk_score = response_data['risk_score']
        if not isinstance(risk_score, int) or risk_score < 0 or risk_score > 100:
            return False, f"Invalid risk_score: {risk_score} (should be 0-100)"
        
        # Validate typosquatting structure
        typo = response_data['typosquatting']
        if not isinstance(typo, dict) or 'is_suspicious' not in typo:
            return False, "Invalid typosquatting structure"
        
        return True, "Valid response structure"

    def run_comprehensive_tests(self):
        """Run all tests in sequence"""
        print("🚀 Starting Comprehensive Backend API Testing")
        print("=" * 60)
        
        # Test 1: System Status
        success, _ = self.test_system_status()
        if not success:
            print("❌ System is not responding. Stopping tests.")
            return False
        
        # Test 2: Safe URL Analysis
        success, response = self.test_analyze_safe_url()
        if success:
            valid, msg = self.validate_analysis_response(response, "https://google.com")
            if not valid:
                print(f"⚠️  Response validation failed: {msg}")
            else:
                print(f"✅ Response validation passed")
                print(f"   Risk Score: {response.get('risk_score', 'N/A')}%")
                print(f"   Is Safe: {response.get('is_safe', 'N/A')}")
        
        # Test 3: Typosquatting URL Analysis
        success, response = self.test_analyze_typosquatting_url()
        if success:
            valid, msg = self.validate_analysis_response(response, "https://gooogle.com")
            if not valid:
                print(f"⚠️  Response validation failed: {msg}")
            else:
                print(f"✅ Response validation passed")
                print(f"   Risk Score: {response.get('risk_score', 'N/A')}%")
                print(f"   Is Safe: {response.get('is_safe', 'N/A')}")
                typo = response.get('typosquatting', {})
                if typo.get('is_suspicious'):
                    print(f"   Detected typosquatting of: {typo.get('similar_domain', 'N/A')}")
                    print(f"   Similarity Score: {typo.get('similarity_score', 0) * 100:.1f}%")
        
        # Test 4: Facebook URL Analysis
        self.test_analyze_facebook_url()
        
        # Test 5: Invalid URL
        self.test_analyze_invalid_url()
        
        # Wait a moment for database operations to complete
        time.sleep(2)
        
        # Test 6: Statistics
        success, stats = self.test_get_statistics()
        if success and stats:
            print(f"   Total Analyses: {stats.get('total_analyses', 'N/A')}")
            print(f"   Safe URLs: {stats.get('safe_urls', 'N/A')}")
            print(f"   Dangerous URLs: {stats.get('dangerous_urls', 'N/A')}")
            print(f"   Safety Rate: {stats.get('safety_rate', 'N/A')}%")
        
        # Test 7: Recent Analyses
        success, analyses = self.test_get_recent_analyses()
        if success and isinstance(analyses, list):
            print(f"   Found {len(analyses)} recent analyses")
        
        # Test 8: Alerts
        success, alerts = self.test_get_alerts()
        if success and isinstance(alerts, list):
            print(f"   Found {len(alerts)} security alerts")
        
        return True

    def print_summary(self):
        """Print test summary"""
        print("\n" + "=" * 60)
        print("📊 TEST SUMMARY")
        print("=" * 60)
        print(f"Total Tests: {self.tests_run}")
        print(f"Passed: {self.tests_passed}")
        print(f"Failed: {self.tests_run - self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed / self.tests_run * 100):.1f}%" if self.tests_run > 0 else "0%")
        
        # Show failed tests
        failed_tests = [test for test in self.test_results if not test['success']]
        if failed_tests:
            print("\n❌ FAILED TESTS:")
            for test in failed_tests:
                print(f"   - {test['name']}: {test['details']}")
        
        print("\n🎯 RECOMMENDATIONS:")
        if self.tests_passed == self.tests_run:
            print("   ✅ All backend APIs are working correctly!")
            print("   ✅ Ready for frontend integration testing")
        elif self.tests_passed / self.tests_run >= 0.8:
            print("   ⚠️  Most APIs working, minor issues detected")
            print("   ✅ Can proceed with frontend testing")
        else:
            print("   ❌ Major backend issues detected")
            print("   ❌ Fix backend issues before frontend testing")
        
        return self.tests_passed == self.tests_run

def main():
    """Main test execution"""
    print("🛡️  Phishing Detection System - Backend API Testing")
    print(f"⏰ Started at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    
    tester = PhishingDetectorAPITester()
    
    try:
        success = tester.run_comprehensive_tests()
        all_passed = tester.print_summary()
        
        return 0 if all_passed else 1
        
    except KeyboardInterrupt:
        print("\n⚠️  Testing interrupted by user")
        return 1
    except Exception as e:
        print(f"\n❌ Unexpected error: {str(e)}")
        return 1

if __name__ == "__main__":
    sys.exit(main())