import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import express from 'express';
import path from 'path';
import fs from 'fs';
import sharp from 'sharp';
import nodemailer from 'nodemailer';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { Product, Order, Coupon } from './types';
import { SEED_PRODUCTS } from './seedData';

dotenv.config();

export function createApiApp() {
  const app = express();

  // CORS configuration for split Netlify frontend + Oracle Cloud backend deployment
  const allowedOrigins = (process.env.FRONTEND_URL || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);

  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin) {
      const isAllowed =
        allowedOrigins.length === 0 ||
        allowedOrigins.includes('*') ||
        allowedOrigins.includes(origin) ||
        origin.startsWith('http://localhost:') ||
        origin.startsWith('http://127.0.0.1:');

      if (isAllowed) {
        res.header('Access-Control-Allow-Origin', origin);
        res.header('Vary', 'Origin');
        res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
        res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
        res.header('Access-Control-Allow-Credentials', 'true');
      }
    }

    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp-relay.brevo.com',
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    auth: {
      user: process.env.SMTP_USER || 'b24845001@smtp-brevo.com',
      pass: process.env.SMTP_PASS || ''
    }
  });

  const isEmailConfigured = () => Boolean(process.env.BREVO_API_KEY?.trim() || process.env.SMTP_PASS?.trim());

  const sendEmail = async (options: {
    fromName: string;
    fromEmail: string;
    to: string;
    subject: string;
    html: string;
  }) => {
    const brevoApiKey = process.env.BREVO_API_KEY?.trim();
    if (brevoApiKey) {
      const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': brevoApiKey,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          sender: { name: options.fromName, email: options.fromEmail },
          to: [{ email: options.to }],
          subject: options.subject,
          htmlContent: options.html
        })
      });

      const bodyText = await response.text();
      if (!response.ok) {
        throw new Error(`Brevo API error (${response.status}): ${bodyText}`);
      }
      let messageId = 'brevo-api';
      try {
        const parsed = JSON.parse(bodyText);
        if (parsed.messageId) messageId = parsed.messageId;
      } catch {
        // ignore JSON parse issues
      }
      return { messageId };
    }

    return transporter.sendMail({
      from: `"${options.fromName}" <${options.fromEmail}>`,
      to: options.to,
      subject: options.subject,
      html: options.html
    });
  };

  const sendAdminNewOrderEmail = async (transactionId: string, total: string, itemsCount: number) => {
    const adminEmail = process.env.ADMIN_EMAIL || process.env.VITE_ADMIN_USER;
    if (!isEmailConfigured() || !adminEmail) return;
    const frontendBase = allowedOrigins[0] || 'https://thenixonstudio.com';

    const htmlContent = `
      <h2>New Order Received!</h2>
      <p>A new order has been placed on Nixon Studio.</p>
      <ul>
        <li><b>Transaction ID:</b> ${transactionId}</li>
        <li><b>Total Amount:</b> ${total}</li>
        <li><b>Number of Items:</b> ${itemsCount}</li>
      </ul>
      <p><a href="${frontendBase}">View Admin Dashboard</a></p>
    `;

    try {
      const info = await sendEmail({
        fromName: 'Nixon System',
        fromEmail: 'support@thenixonstudio.com',
        to: adminEmail,
        subject: `[Admin Alert] New Order - ${transactionId}`,
        html: htmlContent
      });
      console.log(`Admin alert email sent! Message ID: ${info.messageId}`);
    } catch (error) {
      console.error("Error sending admin alert:", error);
    }
  };

  const sendWelcomeEmail = async (customerName: string, customerEmail: string) => {
    if (!isEmailConfigured()) return;
    const frontendBase = allowedOrigins[0] || 'https://thenixonstudio.com';
    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Welcome to Nixon Studio</title>
</head>
<body style="margin: 0; padding: 0; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #111111;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #111111; padding: 40px 20px;">
        <tr>
            <td align="center">
                <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; overflow: hidden;">
                    <tr>
                        <td style="background-color: #000000; padding: 40px 20px; text-align: center; border-bottom: 1px solid #333333;">
                            <h1 style="color: #ffffff; margin: 0; font-size: 28px; letter-spacing: 4px; text-transform: uppercase;">NIXON STUDIO&reg;</h1>
                            <p style="color: #888888; margin: 10px 0 0 0; font-size: 11px; letter-spacing: 2px;">CUSTOM APPAREL STORE</p>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 40px;">
                            <h2 style="color: #000000; margin-top: 0; font-size: 18px; letter-spacing: 1px;">WELCOME TO THE SYNDICATE</h2>
                            <p style="color: #333333; font-size: 15px; line-height: 1.6;">Hey <b>${customerName}</b>,</p>
                            <p style="color: #555555; font-size: 15px; line-height: 1.6;">Your account has been officially verified. We're thrilled to have you here.</p>
                            <p style="color: #555555; font-size: 15px; line-height: 1.6;">Explore our latest drops, custom apparel, and premium streetwear today.</p>
                            <table width="100%" cellpadding="0" cellspacing="0" style="margin-top: 40px;">
                                <tr>
                                    <td align="center">
                                        <a href="${frontendBase}" style="background-color: #000000; color: #ffffff; text-decoration: none; padding: 16px 32px; font-weight: bold; display: inline-block; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">Enter Store</a>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                    <tr>
                        <td style="background-color: #000000; padding: 30px; text-align: center;">
                            <p style="margin: 0; color: #ffffff; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; font-weight: bold;">Craftsmanship & Logistics Protocol</p>
                            <p style="margin: 10px 0 0 0; color: #777777; font-size: 12px; line-height: 1.5;">We supply custom premium hoodies, high-density puff t-shirts, caps, and outerwear. Manufactured with high-fidelity embroidery machines and premium eco-friendly screen print techniques.</p>
                            <p style="margin: 20px 0 0 0; color: #444444; font-size: 11px;">&copy; ${new Date().getFullYear()} Nixon Studio. All rights reserved.</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
    `;
    try {
      await sendEmail({
        fromName: 'Nixon Studio',
        fromEmail: 'support@thenixonstudio.com',
        to: customerEmail,
        subject: `Welcome to Nixon Studio`,
        html: htmlContent
      });
    } catch (error) {
      console.error("Error sending welcome email:", error);
    }
  };

  const sendOrderStatusEmail = async (customerName: string, customerEmail: string, orderId: string, status: string, trackingNumber?: string) => {
    if (!isEmailConfigured()) return;
    const frontendBase = allowedOrigins[0] || 'https://thenixonstudio.com';

    let statusMessage = '';
    let subject = `Order Update - ${orderId}`;

    if (status === 'Shipped') {
      statusMessage = `Great news! Your order <b>${orderId}</b> has been shipped.`;
      if (trackingNumber) {
        statusMessage += `<br/><br/>You can track your package using this tracking number: <b>${trackingNumber}</b>`;
      }
      subject = `Your Order has Shipped! - ${orderId}`;
    } else if (status === 'Delivered') {
      statusMessage = `Your order <b>${orderId}</b> has been delivered. Thank you for shopping with us! For security systems, please expect an installation follow-up soon.`;
      subject = `Your Order has been Delivered! - ${orderId}`;
    } else {
      statusMessage = `The status of your order <b>${orderId}</b> has been updated to: <b>${status}</b>`;
    }

    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Order Update</title>
</head>
<body style="margin: 0; padding: 0; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #111111;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #111111; padding: 40px 20px;">
        <tr>
            <td align="center">
                <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; overflow: hidden;">
                    <tr>
                        <td style="background-color: #000000; padding: 40px 20px; text-align: center; border-bottom: 1px solid #333333;">
                            <h1 style="color: #ffffff; margin: 0; font-size: 28px; letter-spacing: 4px; text-transform: uppercase;">NIXON STUDIO&reg;</h1>
                            <p style="color: #888888; margin: 10px 0 0 0; font-size: 11px; letter-spacing: 2px;">CUSTOM APPAREL STORE</p>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 40px;">
                            <h2 style="color: #000000; margin-top: 0; font-size: 18px; letter-spacing: 1px;">ORDER STATUS UPDATE</h2>
                            <p style="color: #333333; font-size: 15px; line-height: 1.6;">Hey <b>${customerName}</b>,</p>
                            <p style="color: #555555; font-size: 15px; line-height: 1.6;">${statusMessage}</p>
                            <table width="100%" cellpadding="0" cellspacing="0" style="margin-top: 40px;">
                                <tr>
                                    <td align="center">
                                        <a href="${frontendBase}" style="background-color: #000000; color: #ffffff; text-decoration: none; padding: 16px 32px; font-weight: bold; display: inline-block; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">View Order</a>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                    <tr>
                        <td style="background-color: #000000; padding: 30px; text-align: center;">
                            <p style="margin: 0; color: #ffffff; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; font-weight: bold;">Craftsmanship & Logistics Protocol</p>
                            <p style="margin: 10px 0 0 0; color: #777777; font-size: 12px; line-height: 1.5;">We supply custom premium hoodies, high-density puff t-shirts, caps, and outerwear. Manufactured with high-fidelity embroidery machines and premium eco-friendly screen print techniques.</p>
                            <p style="margin: 20px 0 0 0; color: #444444; font-size: 11px;">&copy; ${new Date().getFullYear()} Nixon Studio. All rights reserved.</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
    `;
    try {
      await sendEmail({
        fromName: 'Nixon Studio',
        fromEmail: 'support@thenixonstudio.com',
        to: customerEmail,
        subject,
        html: htmlContent
      });
    } catch (error) {
      console.error("Error sending order status email:", error);
    }
  };

  const sendOrderConfirmationEmail = async (customerName: string, customerEmail: string, transactionId: string, orderTotal: string, items: any[]) => {
    if (!isEmailConfigured()) {
      console.log(`\n=============================================================`);
      console.log(`📨 [SIMULATED EMAIL DISPATCH] AWS SES / SendGrid Server SMTP`);
      console.log(`To: ${customerEmail}`);
      console.log(`Created ${items.length} orders for Transaction ID: ${transactionId}`);
      console.log(`=============================================================`);
      return;
    }

    await sendAdminNewOrderEmail(transactionId, orderTotal, items.length);
    const frontendBase = allowedOrigins[0] || 'https://thenixonstudio.com';

    const itemsHtml = items.map((item: any) => `
      <tr style="border-bottom: 1px solid #eeeeee;">
          <td style="padding: 20px 0;">
              <p style="margin: 0; color: #000000; font-weight: bold; font-size: 14px;">${item.product?.name || 'Product'}</p>
              <p style="margin: 5px 0 0 0; color: #777777; font-size: 13px;">${item.selectedColor ? `Color: ${item.selectedColor}` : ''} ${item.selectedSize ? `| Size: ${item.selectedSize}` : ''}</p>
          </td>
          <td style="padding: 20px 0; text-align: center; color: #333333; font-size: 14px;">${item.quantity}</td>
          <td style="padding: 20px 0; text-align: right; color: #333333; font-size: 14px;">₹${item.product?.price || 0}</td>
      </tr>
    `).join('');

    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Order Confirmation - Nixon Studio</title>
</head>
<body style="margin: 0; padding: 0; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #111111;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #111111; padding: 40px 20px;">
        <tr>
            <td align="center">
                <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; overflow: hidden;">
                    <tr>
                        <td style="background-color: #000000; padding: 40px 20px; text-align: center; border-bottom: 1px solid #333333;">
                            <h1 style="color: #ffffff; margin: 0; font-size: 28px; letter-spacing: 4px; text-transform: uppercase;">NIXON STUDIO&reg;</h1>
                            <p style="color: #888888; margin: 10px 0 0 0; font-size: 11px; letter-spacing: 2px;">CUSTOM APPAREL STORE</p>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 40px;">
                            <h2 style="color: #000000; margin-top: 0; font-size: 18px; letter-spacing: 1px;">ORDER CONFIRMATION</h2>
                            <p style="color: #333333; font-size: 15px; line-height: 1.6;">Hey <b>${customerName}</b>,</p>
                            <p style="color: #555555; font-size: 15px; line-height: 1.6;">Your premium threads are officially in the queue. We've received your order <b>${transactionId}</b> and our team is prepping it for production.</p>
                            <table width="100%" cellpadding="0" cellspacing="0" style="margin-top: 30px; border-collapse: collapse;">
                                <thead>
                                    <tr style="border-bottom: 2px solid #000000;">
                                        <th style="padding: 15px 0; text-align: left; color: #000000; font-size: 12px; text-transform: uppercase; letter-spacing: 1px;">Item</th>
                                        <th style="padding: 15px 0; text-align: center; color: #000000; font-size: 12px; text-transform: uppercase; letter-spacing: 1px;">Qty</th>
                                        <th style="padding: 15px 0; text-align: right; color: #000000; font-size: 12px; text-transform: uppercase; letter-spacing: 1px;">Price</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${itemsHtml}
                                    <tr>
                                        <td colspan="2" style="padding: 20px 0; text-align: right; font-weight: bold; color: #000000; font-size: 16px; text-transform: uppercase;">Total</td>
                                        <td style="padding: 20px 0; text-align: right; font-weight: bold; color: #000000; font-size: 16px;">${orderTotal}</td>
                                    </tr>
                                </tbody>
                            </table>
                            <table width="100%" cellpadding="0" cellspacing="0" style="margin-top: 40px;">
                                <tr>
                                    <td align="center">
                                        <a href="${frontendBase}" style="background-color: #000000; color: #ffffff; text-decoration: none; padding: 16px 32px; font-weight: bold; display: inline-block; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">View Order Status</a>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                    <tr>
                        <td style="background-color: #000000; padding: 30px; text-align: center;">
                            <p style="margin: 0; color: #ffffff; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; font-weight: bold;">Craftsmanship & Logistics Protocol</p>
                            <p style="margin: 10px 0 0 0; color: #777777; font-size: 12px; line-height: 1.5;">We supply custom premium hoodies, high-density puff t-shirts, caps, and outerwear. Manufactured with high-fidelity embroidery machines and premium eco-friendly screen print techniques.</p>
                            <p style="margin: 20px 0 0 0; color: #444444; font-size: 11px;">&copy; ${new Date().getFullYear()} Nixon Studio. All rights reserved.</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
    `;

    try {
      const info = await sendEmail({
        fromName: 'Nixon Studio',
        fromEmail: 'support@thenixonstudio.com',
        to: customerEmail,
        subject: `Order Confirmation - ${transactionId}`,
        html: htmlContent
      });
      console.log(`Professional Email sent successfully! Message ID: ${info.messageId}`);
    } catch (error) {
      console.error("Error sending email:", error);
    }
  };

  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ limit: '50mb', extended: true }));

  // ---- MONGODB SCHEMA DEFINITIONS ----
  const productSchema = new mongoose.Schema({
    id: { type: String, required: true },
    name: { type: String, required: true },
    category: { type: String, required: true },
    price: { type: Number, required: true },
    description: { type: String },
    additionalInfo: { type: String },
    patternUrl: { type: String },
    images: [{ type: String }],
    galleryImages: [{ type: String }],
    colorImages: { type: mongoose.Schema.Types.Mixed },
    colorHexes: { type: mongoose.Schema.Types.Mixed },
    colors: [{ type: String }],
    sizes: [{ type: String }],
    available: { type: Boolean, default: true },
    isCustomizable: { type: Boolean, default: true },
    quantity: { type: Number, default: 50 },
    colorQuantity: { type: mongoose.Schema.Types.Mixed },
    position: { type: Number, default: 0 }
  }, { timestamps: true });

  const orderItemSchema = new mongoose.Schema({
    product: productSchema,
    quantity: { type: Number, required: true },
    selectedColor: { type: String, required: true },
    selectedSize: { type: String, required: true },
    customDesign: { type: mongoose.Schema.Types.Mixed }
  });

  const orderSchema = new mongoose.Schema({
    id: { type: String, required: true },
    customerName: { type: String, required: true },
    customerEmail: { type: String, required: true },
    phoneNumber: { type: String, required: true },
    shippingAddress: { type: String, required: true },
    items: [orderItemSchema],
    subtotal: { type: Number, required: true },
    discountApplied: { type: Number, default: 0 },
    total: { type: Number, required: true },
    couponCode: { type: String },
    paymentMethod: { type: String, default: 'UPI_QR' },
    transactionId: { type: String, required: true },
    upiReceipt: { type: String },
    paymentVerified: { type: Boolean, default: false },
    status: { type: String, default: 'Pending' },
    trackingNumber: { type: String },
    date: { type: String },
    notes: { type: String }
  }, { timestamps: true });

  const couponSchema = new mongoose.Schema({
    code: { type: String, required: true },
    discountType: { type: String, required: true },
    value: { type: Number, required: true },
    isActive: { type: Boolean, default: true }
  });

  const userSchema = new mongoose.Schema({
    firebase_uid: { type: String, required: true, unique: true },
    name: { type: String },
    email: { type: String },
    phone: { type: String },
    photoURL: { type: String },
    wishlist: [{ type: String }],
    orders: [{ type: mongoose.Schema.Types.Mixed }],
    address: {
      street: { type: String },
      city: { type: String },
      zip: { type: String },
      country: { type: String }
    },
    addresses: [{
      id: { type: String },
      street: { type: String },
      city: { type: String },
      zip: { type: String },
      country: { type: String },
      isDefault: { type: Boolean }
    }]
  }, { timestamps: true });

  const UserModel = (mongoose.models.User as mongoose.Model<any>) || mongoose.model<any>('User', userSchema);
  const ProductModel = (mongoose.models.Product as mongoose.Model<any>) || mongoose.model<any>('Product', productSchema);
  const OrderModel = (mongoose.models.Order as mongoose.Model<any>) || mongoose.model<any>('Order', orderSchema);
  const CouponModel = (mongoose.models.Coupon as mongoose.Model<any>) || mongoose.model<any>('Coupon', couponSchema);

  const MONGODB_URI = process.env.MONGODB_URI?.trim() || "";
  const useMongo = Boolean(MONGODB_URI && MONGODB_URI.startsWith("mongodb"));

  if (useMongo && mongoose.connection.readyState === 0) {
    mongoose.connect(MONGODB_URI)
      .then(() => {
        console.log('MongoDB cluster connected successfully.');
        console.log('Target Database:', mongoose.connection.name);
      })
      .catch(err => {
        console.error('MongoDB connection error:', err);
      });
  }

  // ---- FALLBACK FILE DATABASE SETUP ----
  const BASE_DIR = fs.existsSync(path.join(process.cwd(), 'backend', 'data'))
    ? path.join(process.cwd(), 'backend')
    : process.cwd();

  const DATA_DIR = path.join(BASE_DIR, 'data');
  const UPLOAD_DIR = path.join(BASE_DIR, 'uploads');
  const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');
  const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');
  const COUPONS_FILE = path.join(DATA_DIR, 'coupons.json');

  function initDatabase() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(PRODUCTS_FILE)) {
      fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(SEED_PRODUCTS, null, 2), 'utf-8');
    }
    if (!fs.existsSync(ORDERS_FILE)) {
      fs.writeFileSync(ORDERS_FILE, JSON.stringify([], null, 2), 'utf-8');
    }
    if (!fs.existsSync(COUPONS_FILE)) {
      const defaultCoupons: Coupon[] = [
        { code: "NIXON10", discountType: "Percentage", value: 10, isActive: true },
        { code: "STUDIO30", discountType: "Percentage", value: 30, isActive: true },
        { code: "FLAT50", discountType: "FixedAmount", value: 50, isActive: true }
      ];
      fs.writeFileSync(COUPONS_FILE, JSON.stringify(defaultCoupons, null, 2), 'utf-8');
    }
  }

  initDatabase();

  function readJSON<T>(filePath: string): T {
    try {
      const data = fs.readFileSync(filePath, 'utf-8');
      return JSON.parse(data) as T;
    } catch (error) {
      console.error(`Read error mapping: ${filePath}`, error);
      return [] as unknown as T;
    }
  }

  function writeJSON<T>(filePath: string, data: T): void {
    try {
      fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
    } catch (error) {
      console.error(`Write error mapping: ${filePath}`, error);
    }
  }

  // Health check for Oracle Cloud / Load Balancers
  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'nixon-studio-backend',
      mongoConfigured: useMongo,
      mongoConnected: mongoose.connection.readyState === 1
    });
  });

  // 0. USERS API
  app.get('/api/users/:uid', async (req, res) => {
    try {
      const { uid } = req.params;
      if (useMongo) {
        let user = await UserModel.findOne({ firebase_uid: uid });
        if (!user) {
          user = await UserModel.create({
            firebase_uid: uid,
            wishlist: [],
            orders: [],
            address: { street: '', city: '', zip: '', country: '' },
            addresses: []
          });
        }
        return res.json(user);
      }
      res.json({ wishlist: [], orders: [] });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch user data' });
    }
  });

  app.put('/api/users/:uid', async (req, res) => {
    try {
      const { uid } = req.params;
      const updates = req.body;

      console.log(`[API] PUT /api/users/${uid} - useMongo is: ${useMongo}`);

      if (useMongo) {
        const user = await UserModel.findOneAndUpdate(
          { firebase_uid: uid },
          { $set: updates },
          { new: true, upsert: true }
        );
        console.log(`[API] Saved to MongoDB successfully`, user?.firebase_uid);
        return res.json(user);
      }
      console.warn(`[API] MongoDB not used, returning fallback success.`);
      res.json({ success: true });
    } catch (err: any) {
      console.error(`[API] PUT Error:`, err);
      res.status(500).json({ error: err.message });
    }
  });

  // 1. PRODUCTS API
  app.get('/api/products', async (_req, res) => {
    try {
      let allProducts: Product[] = [];
      if (useMongo) {
        allProducts = await ProductModel.find({});
      } else {
        allProducts = readJSON<Product[]>(PRODUCTS_FILE);
      }
      res.json(allProducts);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch products' });
    }
  });

  app.post('/api/products', async (req, res) => {
    try {
      const { name, category, price, description, additionalInfo, patternUrl, images, galleryImages, colors, sizes, isCustomizable, colorImages, colorHexes, quantity, colorQuantity } = req.body;

      if (!name || !price || !category) {
        res.status(400).json({ error: "Missing required fields: Title, category, price" });
        return;
      }

      const newProduct = {
        id: `ns-custom-${Date.now()}`,
        name,
        category,
        price: Number(price),
        description: description || '',
        additionalInfo: additionalInfo || '',
        patternUrl: patternUrl || '',
        images: Array.isArray(images) && images.length > 0 ? images : ["https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=600&auto=format&fit=crop"],
        galleryImages: Array.isArray(galleryImages) ? galleryImages : [],
        colorImages: colorImages || {},
        colorHexes: colorHexes || {},
        colors: Array.isArray(colors) && colors.length > 0 ? colors : ["Core Black"],
        sizes: Array.isArray(sizes) && sizes.length > 0 ? sizes : ["L"],
        available: true,
        isCustomizable: isCustomizable === undefined ? true : Boolean(isCustomizable),
        quantity: quantity !== undefined ? Number(quantity) : 50,
        colorQuantity: colorQuantity || {}
      };

      if (useMongo) {
        await ProductModel.create(newProduct);
        return res.status(201).json(newProduct);
      }

      const products = readJSON<Product[]>(PRODUCTS_FILE);
      products.push(newProduct);
      writeJSON(PRODUCTS_FILE, products);
      res.status(201).json(newProduct);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/products/positions', async (req, res) => {
    try {
      const { positions } = req.body;
      if (!positions) {
        return res.status(400).json({ error: "No positions provided" });
      }

      if (useMongo) {
        const bulkOps = Object.keys(positions).map(id => ({
          updateOne: {
            filter: { id },
            update: { $set: { position: positions[id] } }
          }
        }));
        await ProductModel.bulkWrite(bulkOps);
      } else {
        const products = readJSON<Product[]>(PRODUCTS_FILE);
        const newProducts = products.map(p => {
          if (positions[p.id] !== undefined) {
            return { ...p, position: positions[p.id] };
          }
          return p;
        });
        writeJSON(PRODUCTS_FILE, newProducts);
      }
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/products/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;

      if (useMongo) {
        const product = await ProductModel.findOneAndUpdate({ id }, updates, { new: true });
        if (!product) {
          res.status(404).json({ error: "Product not found" });
          return;
        }
        return res.json(product);
      } else {
        const products = readJSON<Product[]>(PRODUCTS_FILE);
        const productIndex = products.findIndex(p => p.id === id);

        if (productIndex === -1) {
          res.status(404).json({ error: "Product not found" });
          return;
        }

        products[productIndex] = { ...products[productIndex], ...updates };
        writeJSON(PRODUCTS_FILE, products);
        res.json(products[productIndex]);
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/products/:id', async (req, res) => {
    try {
      const { id } = req.params;

      if (useMongo) {
        const product = await ProductModel.findOneAndDelete({ id });
        if (!product) return res.status(404).json({ error: "Product not found" });
        res.json({ success: true });
      } else {
        const products = readJSON<Product[]>(PRODUCTS_FILE);
        const newProducts = products.filter(p => p.id !== id);
        if (newProducts.length === products.length) return res.status(404).json({ error: "Product not found" });

        writeJSON(PRODUCTS_FILE, newProducts);
        res.json({ success: true });
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/products/:id/reviews', async (req, res) => {
    try {
      const { id } = req.params;
      const review = req.body;

      if (!review.author || !review.rating || !review.comment) {
        return res.status(400).json({ error: "Missing review fields" });
      }

      const newReview = { id: `rev-${Date.now()}`, date: new Date().toISOString(), ...review };

      if (useMongo) {
        const product = await ProductModel.findOneAndUpdate(
          { id },
          { $push: { reviews: newReview } },
          { new: true }
        );
        if (!product) return res.status(404).json({ error: "Product not found" });
        res.json(product);
      } else {
        const products = readJSON<Product[]>(PRODUCTS_FILE);
        const productIndex = products.findIndex(p => p.id === id);
        if (productIndex === -1) return res.status(404).json({ error: "Product not found" });

        if (!products[productIndex].reviews) {
          products[productIndex].reviews = [];
        }
        products[productIndex].reviews!.push(newReview);
        writeJSON(PRODUCTS_FILE, products);
        res.json(products[productIndex]);
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // 2. COUPONS API
  app.get('/api/coupons', async (_req, res) => {
    try {
      if (useMongo) {
        const coupons = await CouponModel.find({});
        if (coupons.length > 0) return res.json(coupons);
      }
      const coupons = readJSON<Coupon[]>(COUPONS_FILE);
      res.json(coupons);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch coupons' });
    }
  });

  app.post('/api/coupons', async (req, res) => {
    try {
      const { code, discountType, value, isActive } = req.body;
      if (!code || !discountType || value === undefined) {
        res.status(400).json({ error: "Missing code, discountType, or value parameters" });
        return;
      }

      const normalizedCode = code.trim().toUpperCase();

      const newCoupon = {
        code: normalizedCode,
        discountType,
        value: Number(value),
        isActive: isActive === undefined ? true : Boolean(isActive)
      };

      if (useMongo) {
        const existing = await CouponModel.findOne({ code: normalizedCode });
        if (existing) {
          res.status(400).json({ error: "Coupon code already exists" });
          return;
        }
        await CouponModel.create(newCoupon);
        return res.status(201).json(newCoupon);
      }

      const coupons = readJSON<Coupon[]>(COUPONS_FILE);
      if (coupons.some(c => c.code === normalizedCode)) {
        res.status(400).json({ error: "Coupon code already exists" });
        return;
      }

      coupons.push(newCoupon as Coupon);
      writeJSON(COUPONS_FILE, coupons);
      res.status(201).json(newCoupon);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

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
  app.get('/api/orders', async (_req, res) => {
    try {
      if (useMongo) {
        const ordersRes = await OrderModel.find().sort({ createdAt: -1 });
        if (ordersRes.length > 0) return res.json(ordersRes);
      }
      const orders = readJSON<Order[]>(ORDERS_FILE);
      res.json(orders);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch orders' });
    }
  });

  app.get('/api/orders/user/:email', async (req, res) => {
    try {
      const { email } = req.params;
      if (useMongo) {
        const ordersRes = await OrderModel.find({ customerEmail: email }).sort({ _id: -1 });
        return res.json(ordersRes);
      }
      const orders = readJSON<Order[]>(ORDERS_FILE);
      res.json(orders.filter(o => o.customerEmail === email));
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch orders' });
    }
  });

  app.post('/api/orders', async (req, res) => {
    try {
      const { customerName, customerEmail, phoneNumber, shippingAddress, items, total, couponCode, transactionId, upiReceipt, notes } = req.body;

      if (!customerName || !customerEmail || !phoneNumber || !shippingAddress || !items || !transactionId) {
        res.status(400).json({ error: "Missing required fields: Name, Email, Phone, Shipping Address, Items, Transaction ID" });
        return;
      }

      if (useMongo) {
        const existing = await OrderModel.findOne({ transactionId });
        if (existing) {
          res.status(400).json({ error: "Transaction ID already submitted for verification" });
          return;
        }

        const newOrders = items.map((item: any, index: number) => {
          const itemPrice = item.customDesign?.totalPrice ?? item.product.price;
          return {
            id: `ns-order-${Date.now()}-${index + 1}`,
            customerName,
            customerEmail,
            phoneNumber,
            shippingAddress,
            items: [item],
            subtotal: itemPrice * item.quantity,
            discountApplied: 0,
            total: itemPrice * item.quantity,
            couponCode,
            paymentMethod: 'UPI_QR',
            transactionId,
            upiReceipt,
            paymentVerified: false,
            status: 'Pending',
            date: new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString(),
            notes
          };
        });

        await OrderModel.insertMany(newOrders);
        void sendOrderConfirmationEmail(customerName, customerEmail, transactionId, `₹${total}`, items).catch(err => {
          console.error("Background order confirmation email failed:", err);
        });

        res.status(201).json({ message: "Orders created successfully", count: newOrders.length });
        return;
      } else {
        const orders = readJSON<Order[]>(ORDERS_FILE);

        if (orders.some(o => o.transactionId === transactionId)) {
          res.status(400).json({ error: "Transaction ID already submitted for verification" });
          return;
        }

        const newOrders = items.map((item: any, index: number) => {
          const itemPrice = item.customDesign?.totalPrice ?? item.product.price;
          return {
            id: `ns-order-${Date.now()}-${index + 1}`,
            customerName,
            customerEmail,
            phoneNumber,
            shippingAddress,
            items: [item],
            subtotal: itemPrice * item.quantity,
            discountApplied: 0,
            total: itemPrice * item.quantity,
            couponCode,
            paymentMethod: 'UPI_QR',
            transactionId,
            upiReceipt,
            paymentVerified: false,
            status: 'Pending',
            date: new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString(),
            notes
          };
        });

        for (const newOrder of newOrders) {
          orders.unshift(newOrder as Order);
        }
        writeJSON(ORDERS_FILE, orders);

        void sendOrderConfirmationEmail(customerName, customerEmail, transactionId, `₹${total}`, items).catch(err => {
          console.error("Background order confirmation email failed:", err);
        });

        res.status(201).json({ message: "Orders created successfully", count: newOrders.length });
        return;
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/orders/:id/status', async (req, res) => {
    try {
      const { id } = req.params;
      const { status, paymentVerified, trackingNumber } = req.body;

      let order: any;

      if (useMongo) {
        const updates: any = {};
        if (status) updates.status = status;
        if (paymentVerified !== undefined) updates.paymentVerified = Boolean(paymentVerified);
        if (trackingNumber) updates.trackingNumber = trackingNumber;

        order = await OrderModel.findOneAndUpdate({ id }, updates, { new: true });
        if (!order) {
          res.status(404).json({ error: "Order not found" });
          return;
        }
      } else {
        const orders = readJSON<Order[]>(ORDERS_FILE);
        const orderIndex = orders.findIndex(o => o.id === id);

        if (orderIndex === -1) {
          res.status(404).json({ error: "Order not found" });
          return;
        }

        order = orders[orderIndex];
        if (status) order.status = status;
        if (paymentVerified !== undefined) order.paymentVerified = Boolean(paymentVerified);
        if (trackingNumber) order.trackingNumber = trackingNumber;

        writeJSON(ORDERS_FILE, orders);
      }

      if (status === 'Shipped' || status === 'Delivered' || status === 'Manufacturing' || status === 'Cancelled' || status === 'Ready') {
        void sendOrderStatusEmail(order.customerName, order.customerEmail, order.id, order.status, order.trackingNumber).catch(err => {
          console.error("Background order status email failed:", err);
        });
      }

      res.json(order);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/emails/welcome', async (req, res) => {
    try {
      const { customerName, customerEmail } = req.body;
      if (!customerName || !customerEmail) {
        res.status(400).json({ error: "Missing required fields" });
        return;
      }
      void sendWelcomeEmail(customerName, customerEmail).catch(err => {
        console.error("Background welcome email failed:", err);
      });
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Abandoned Cart Tracker
  const activeCarts = new Map<string, {
    customerName: string;
    customerEmail: string;
    cartItems: any[];
    lastUpdated: number;
    emailSent: boolean;
  }>();

  app.post('/api/cart/sync', (req, res) => {
    const { customerName, customerEmail, cartItems } = req.body;
    if (!customerEmail) {
      res.status(400).json({ error: "Missing email" });
      return;
    }

    if (cartItems && cartItems.length > 0) {
      activeCarts.set(customerEmail, {
        customerName,
        customerEmail,
        cartItems,
        lastUpdated: Date.now(),
        emailSent: false
      });
    } else {
      activeCarts.delete(customerEmail);
    }
    res.json({ success: true });
  });

  const buildAbandonedCartHtml = (customerName: string, itemsCount: number) => {
    const frontendBase = allowedOrigins[0] || 'https://thenixonstudio.com';
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Did you forget something?</title>
</head>
<body style="margin: 0; padding: 0; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #111111;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #111111; padding: 40px 20px;">
        <tr>
            <td align="center">
                <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; overflow: hidden;">
                    <tr>
                        <td style="background-color: #000000; padding: 40px 20px; text-align: center; border-bottom: 1px solid #333333;">
                            <h1 style="color: #ffffff; margin: 0; font-size: 28px; letter-spacing: 4px; text-transform: uppercase;">NIXON STUDIO&reg;</h1>
                            <p style="color: #888888; margin: 10px 0 0 0; font-size: 11px; letter-spacing: 2px;">CUSTOM APPAREL STORE</p>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 40px;">
                            <h2 style="color: #000000; margin-top: 0; font-size: 18px; letter-spacing: 1px;">CART ABANDONED</h2>
                            <p style="color: #333333; font-size: 15px; line-height: 1.6;">Hey <b>${customerName || 'there'}</b>,</p>
                            <p style="color: #555555; font-size: 15px; line-height: 1.6;">We noticed you left <b>${itemsCount} item(s)</b> in your cart. Your selections are still waiting for you in the vault.</p>
                            <table width="100%" cellpadding="0" cellspacing="0" style="margin-top: 40px;">
                                <tr>
                                    <td align="center">
                                        <a href="${frontendBase}" style="background-color: #000000; color: #ffffff; text-decoration: none; padding: 16px 32px; font-weight: bold; display: inline-block; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">Return to Cart</a>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                    <tr>
                        <td style="background-color: #000000; padding: 30px; text-align: center;">
                            <p style="margin: 0; color: #ffffff; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; font-weight: bold;">Craftsmanship & Logistics Protocol</p>
                            <p style="margin: 10px 0 0 0; color: #777777; font-size: 12px; line-height: 1.5;">We supply custom premium hoodies, high-density puff t-shirts, caps, and outerwear. Manufactured with high-fidelity embroidery machines and premium eco-friendly screen print techniques.</p>
                            <p style="margin: 20px 0 0 0; color: #444444; font-size: 11px;">&copy; ${new Date().getFullYear()} Nixon Studio. All rights reserved.</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
    `;
  };

  setInterval(async () => {
    if (!isEmailConfigured()) return;
    const now = Date.now();
    const ABANDONED_TIMEOUT = 30 * 60 * 1000;

    for (const [email, cartData] of activeCarts.entries()) {
      if (!cartData.emailSent && (now - cartData.lastUpdated) > ABANDONED_TIMEOUT) {
        try {
          await sendEmail({
            fromName: 'Nixon Studio',
            fromEmail: 'support@thenixonstudio.com',
            to: email,
            subject: `Did you forget something? - Nixon Studio`,
            html: buildAbandonedCartHtml(cartData.customerName, cartData.cartItems.length)
          });
          cartData.emailSent = true;
          console.log(`Sent automated abandoned cart email to ${email}`);
        } catch (err) {
          console.error(`Failed abandoned cart email for ${email}:`, err);
        }
      }
    }
  }, 60 * 1000);

  app.post('/api/emails/abandoned-cart', async (req, res) => {
    try {
      const { customerName, customerEmail, cartItems } = req.body;
      if (!customerEmail || !isEmailConfigured()) {
        res.status(400).json({ error: "Missing email or email service not configured" });
        return;
      }
      await sendEmail({
        fromName: 'Nixon Studio',
        fromEmail: 'support@thenixonstudio.com',
        to: customerEmail,
        subject: `You left something behind! - Nixon Studio`,
        html: buildAbandonedCartHtml(customerName, cartItems?.length || 1)
      });
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/emails/promotional', async (req, res) => {
    try {
      const { subject, message, recipientEmails } = req.body;
      if (!subject || !message || !recipientEmails || !Array.isArray(recipientEmails) || !isEmailConfigured()) {
        res.status(400).json({ error: "Missing fields or email service not configured" });
        return;
      }
      for (const email of recipientEmails) {
        await sendEmail({
          fromName: 'Nixon Studio',
          fromEmail: 'marketing@thenixonstudio.com',
          to: email,
          subject,
          html: `<div style="font-family: Arial, sans-serif;">${message}</div>`
        });
      }
      res.json({ success: true, sentCount: recipientEmails.length });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // 4. IMAGE UPLOADS & PROXY
  const s3Client = process.env.AWS_REGION && process.env.AWS_BUCKET_NAME
    ? new S3Client({
        region: process.env.AWS_REGION,
        credentials: {
          accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
        }
      })
    : null;

  async function getBuffer(url: string) {
    let targetUrl = url;
    const frontendBase = allowedOrigins[0] || 'https://thenixonstudio.com';
    if (targetUrl.startsWith('/api/proxy-image?url=')) {
      targetUrl = decodeURIComponent(targetUrl.split('?url=')[1]);
    } else if (targetUrl.startsWith('/')) {
      targetUrl = `${frontendBase}${targetUrl}`;
    }

    if (targetUrl.startsWith('data:')) {
      const p = targetUrl.indexOf('base64,');
      if (p !== -1) {
        const b64 = targetUrl.substring(p + 7);
        return Buffer.from(b64, 'base64');
      } else {
        throw new Error('Unsupported data URI format');
      }
    }

    if (targetUrl.startsWith('http')) {
      const res = await fetch(targetUrl);
      if (!res.ok) throw new Error(`Failed to fetch ${targetUrl}`);
      return Buffer.from(await res.arrayBuffer());
    } else {
      throw new Error('Unsupported image url scheme: ' + targetUrl);
    }
  }

  app.post('/api/composite-image', async (req, res) => {
    try {
      const { bgUrl, stickers, width, height, baseWidth, baseHeight } = req.body;

      const renderW = width || 600;
      const renderH = height || 800;
      const uiWidth = baseWidth || renderW;
      const uiHeight = baseHeight || renderH;
      const scaleX = renderW / uiWidth;
      const scaleY = renderH / uiHeight;

      let image;
      if (bgUrl) {
        const bgBuffer = await getBuffer(bgUrl);
        image = sharp(bgBuffer).resize(renderW, renderH, { fit: 'cover' });
      } else {
        image = sharp({
          create: {
            width: renderW,
            height: renderH,
            channels: 4,
            background: { r: 0, g: 0, b: 0, alpha: 0 }
          }
        });
      }

      const compositeOptions = [];

      for (const st of stickers) {
        try {
          const stBuffer = await getBuffer(st.url);

          let scaledW = Math.round(st.width * scaleX);
          let scaledH = Math.round(st.height * scaleY);
          if (isNaN(scaledW) || scaledW < 1) scaledW = 100;
          if (isNaN(scaledH) || scaledH < 1) scaledH = 100;

          const scaledX = Math.round(st.x * scaleX);
          const scaledY = Math.round(st.y * scaleY);

          let stImg = sharp(stBuffer).resize(scaledW, scaledH, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } });

          if (st.rotation) {
            stImg = stImg.rotate(st.rotation, { background: { r: 0, g: 0, b: 0, alpha: 0 } });
          }

          const stBufferResized = await stImg.png().toBuffer();

          compositeOptions.push({
            input: stBufferResized,
            top: scaledY,
            left: scaledX,
          });
        } catch (err) {
          console.error("Failed to process sticker", st.url, err);
        }
      }

      if (compositeOptions.length > 0) {
        image = image.composite(compositeOptions);
      }

      const finalBuffer = await image.png().toBuffer();
      const fileName = `composite_${Date.now()}_${Math.round(Math.random() * 10000)}.png`;

      if (s3Client && process.env.AWS_BUCKET_NAME) {
        await s3Client.send(new PutObjectCommand({
          Bucket: process.env.AWS_BUCKET_NAME,
          Key: fileName,
          Body: finalBuffer,
          ContentType: 'image/png',
          ACL: 'public-read'
        }));

        const s3Url = `https://${process.env.AWS_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${fileName}`;
        return res.json({
          imageUrl: s3Url,
          status: "Uploaded to real AWS S3 bucket"
        });
      }

      if (!fs.existsSync(UPLOAD_DIR)) {
        fs.mkdirSync(UPLOAD_DIR, { recursive: true });
      }

      fs.writeFileSync(path.join(UPLOAD_DIR, fileName), finalBuffer);
      const localS3Url = `/uploads/${fileName}`;

      res.json({
        imageUrl: localS3Url,
        status: "success"
      });
    } catch (err: any) {
      console.error("Composite image error:", err);
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/proxy-image', async (req, res) => {
    try {
      const imageUrl = req.query.url as string;
      if (!imageUrl) {
        res.status(400).json({ error: "Missing url parameter" });
        return;
      }
      const fetchResponse = await fetch(imageUrl);
      if (!fetchResponse.ok) {
        res.status(fetchResponse.status).send('Cannot fetch image');
        return;
      }
      const buffer = await fetchResponse.arrayBuffer();
      const contentType = fetchResponse.headers.get('content-type') || 'image/jpeg';

      res.setHeader('Content-Type', contentType);
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.send(Buffer.from(buffer));
    } catch (err) {
      res.status(500).send('Proxy error');
    }
  });

  app.use('/uploads', (_req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Methods", "GET, OPTIONS");
    res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept");
    next();
  }, express.static(UPLOAD_DIR));

  app.post('/api/upload', async (req, res) => {
    try {
      const { base64 } = req.body;
      if (!base64) {
        res.status(400).json({ error: "No image file context specified" });
        return;
      }

      const randomizedKey = `ns-asset-${Date.now()}-${Math.round(Math.random() * 100000)}`;

      let data = base64;
      let extension = 'png';
      const matches = base64.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
      if (matches && matches.length === 3) {
        extension = matches[1].split('/')[1] || 'png';
        data = matches[2];
      }

      const buffer = Buffer.from(data, 'base64');
      const actualFileName = `${randomizedKey}.${extension}`;

      if (s3Client && process.env.AWS_BUCKET_NAME) {
        await s3Client.send(new PutObjectCommand({
          Bucket: process.env.AWS_BUCKET_NAME,
          Key: actualFileName,
          Body: buffer,
          ContentEncoding: 'base64',
          ContentType: `image/${extension}`,
          ACL: 'public-read'
        }));

        const s3Url = `https://${process.env.AWS_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${actualFileName}`;

        res.status(201).json({
          imageUrl: s3Url,
          status: "Uploaded to real AWS S3 bucket",
          awsKey: actualFileName
        });
        return;
      }

      if (!fs.existsSync(UPLOAD_DIR)) {
        fs.mkdirSync(UPLOAD_DIR, { recursive: true });
      }

      fs.writeFileSync(path.join(UPLOAD_DIR, actualFileName), buffer);
      const localS3Url = `/uploads/${actualFileName}`;

      res.status(201).json({
        imageUrl: localS3Url,
        status: "Uploaded to secure local storage fallback",
        awsKey: randomizedKey
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/upload', async (req, res) => {
    try {
      const { fileUrl } = req.body;
      if (!fileUrl) {
        res.status(400).json({ error: "No image file url specified" });
        return;
      }

      if (useMongo) {
        const orders = await OrderModel.find().lean();
        const isUsedInOrders = orders.some((order: any) => JSON.stringify(order).includes(fileUrl));
        if (isUsedInOrders) {
          res.status(200).json({ status: "Image preserved because it's linked to an existing order history." });
          return;
        }
      } else {
        const orders = readJSON<Order[]>(ORDERS_FILE);
        const isUsedInOrders = orders.some((order: any) => JSON.stringify(order).includes(fileUrl));
        if (isUsedInOrders) {
          res.status(200).json({ status: "Image preserved because it's linked to an existing order history." });
          return;
        }
      }

      if (s3Client && process.env.AWS_BUCKET_NAME && fileUrl.includes('amazonaws.com')) {
        const urlParts = fileUrl.split('/');
        const key = urlParts[urlParts.length - 1];

        await s3Client.send(new DeleteObjectCommand({
          Bucket: process.env.AWS_BUCKET_NAME,
          Key: key,
        }));
        res.status(200).json({ status: "Deleted from real AWS S3 bucket" });
        return;
      }

      if (fileUrl.includes('/uploads/')) {
        const urlParts = fileUrl.split('/');
        const fileName = urlParts[urlParts.length - 1];
        const localPath = path.join(UPLOAD_DIR, fileName);
        if (fs.existsSync(localPath)) {
          fs.unlinkSync(localPath);
          res.status(200).json({ status: "Deleted from local storage fallback" });
        } else {
          res.status(404).json({ error: "File not found" });
        }
        return;
      }

      res.status(400).json({ error: "Invalid URL for deletion" });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  return app;
}
