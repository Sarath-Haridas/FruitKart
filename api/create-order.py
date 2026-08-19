from http.server import BaseHTTPRequestHandler
import json
import urllib.request
import urllib.error
import base64
import os

class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        content_length = int(self.headers['Content-Length'])
        post_data = self.rfile.read(content_length)
        data = json.loads(post_data)
        
        amount = data.get('amount')
        receipt = data.get('receipt')
        
        RAZORPAY_KEY_ID = os.environ.get('RAZORPAY_KEY_ID', '')
        RAZORPAY_KEY_SECRET = os.environ.get('RAZORPAY_KEY_SECRET', '')
        
        url = "https://api.razorpay.com/v1/orders"
        payload = json.dumps({
            "amount": amount,
            "currency": "INR",
            "receipt": receipt
        }).encode('utf-8')
        
        auth_string = f"{RAZORPAY_KEY_ID}:{RAZORPAY_KEY_SECRET}"
        b64_auth = base64.b64encode(auth_string.encode()).decode()
        
        req = urllib.request.Request(url, data=payload, method='POST')
        req.add_header('Content-Type', 'application/json')
        req.add_header('Authorization', f'Basic {b64_auth}')
        
        try:
            with urllib.request.urlopen(req) as response:
                res_data = response.read()
                self.send_response(200)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                self.wfile.write(res_data)
        except urllib.error.URLError as e:
            self.send_response(500)
            self.end_headers()
            error_msg = e.read() if hasattr(e, 'read') else str(e).encode()
            self.wfile.write(error_msg)
