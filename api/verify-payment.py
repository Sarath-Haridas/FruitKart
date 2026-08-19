from http.server import BaseHTTPRequestHandler
import json
import hmac
import hashlib
import os

class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        content_length = int(self.headers['Content-Length'])
        post_data = self.rfile.read(content_length)
        data = json.loads(post_data)
        
        order_id = data.get('razorpay_order_id', '')
        payment_id = data.get('razorpay_payment_id', '')
        signature = data.get('razorpay_signature', '')
        
        RAZORPAY_KEY_SECRET = os.environ.get('RAZORPAY_KEY_SECRET', '')
        
        msg = f"{order_id}|{payment_id}"
        generated_signature = hmac.new(
            RAZORPAY_KEY_SECRET.encode(), 
            msg.encode(), 
            hashlib.sha256
        ).hexdigest()
        
        if hmac.compare_digest(generated_signature, signature):
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps({"status": "valid"}).encode())
        else:
            self.send_response(400)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps({"status": "invalid"}).encode())
