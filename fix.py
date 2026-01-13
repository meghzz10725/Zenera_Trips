import re

with open('server.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Find and replace the corrupted section
pattern = r"if \(ride\.status !== 'pending'\) \{[\s\S]*?`\);\s*\}"
replacement = """if (ride.status !== 'pending') {
            // Ride already accepted
            return res.send(`
<!DOCTYPE html>
<html>
<head>
  <title>Ride Already Accepted</title>
  <style>
    body { font-family: Arial, sans-serif; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); }
    .container { background: white; padding: 50px; border-radius: 15px; box-shadow: 0 10px 40px rgba(0,0,0,0.2); text-align: center; max-width: 500px; }
    .icon { font-size: 80px; margin-bottom: 20px; }
    h1 { color: #ff6b6b; margin: 0 0 20px 0; }
    p { color: #666; font-size: 18px; line-height: 1.6; }
  </style>
</head>
<body>
  <div class="container">
    <div class="icon">⚠️</div>
    <h1>Ride Already Accepted</h1>
    <p>Sorry, this ride has already been accepted by another driver.</p>
    <p style="margin-top: 30px; font-size: 14px; color: #999;">Thank you for your interest!</p>
  </div>
</body>
</html>
      `);
        }"""

new_content = re.sub(pattern, replacement, content)

with open('server.js', 'w', encoding='utf-8') as f:
    f.write(new_content)

print("✅ Fixed!")
