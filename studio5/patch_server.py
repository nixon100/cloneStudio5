import re

with open('server.ts', 'r') as f:
    content = f.read()

coupon_delete_endpoint = """
app.delete('/api/coupons/:code', async (req, res) => {
  try {
    const { code } = req.params;
    if (useMongo) {
      await CouponModel.deleteOne({ code });
      return res.json({ success: true });
    }
    const coupons = readJSON<Coupon[]>(COUPONS_FILE);
    const updatedCoupons = coupons.filter(c => c.code !== code);
    writeJSON(COUPONS_FILE, updatedCoupons);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 3. ORDERS API
"""

content = content.replace("// 3. ORDERS API", coupon_delete_endpoint)

with open('server.ts', 'w') as f:
    f.write(content)

print("Added DELETE /api/coupons/:code")
