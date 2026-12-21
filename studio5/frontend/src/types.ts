export interface Review {
  id: string;
  author: string;
  rating: number;
  comment: string;
  date: string;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string;
  images: string[]; // Fallback multiple images
  colorImages?: Record<string, string[]>; // Images based on color
  colors: string[];
  colorHexes?: Record<string, string>; // Map color names to accurate hex codes
  sizes: string[];
  available: boolean;
  isCustomizable?: boolean; // Label indicating if custom logos/graphics can be uploaded
  patternUrl?: string; // Optional all-over pattern
  additionalInfo?: string; // Information like materials, make, etc.
  galleryImages?: string[]; // Model images for catalog and product page display
  reviews?: Review[];
  quantity?: number; // Default overall quantity
  colorQuantity?: Record<string, number>; // Specific quantity per color
  position?: number; // Optional position for ordering
}

export interface Coupon {
  code: string;
  discountType: 'Percentage' | 'FixedAmount';
  value: number;
  isActive: boolean;
}

export interface TextFormatConfig {
  text: string;
  fontFamily: string;
  color: string;
  opacity: number;
  letterSpacing: number;
  borderWidth: number;
  borderColor: string;
  shadowColor: string;
  shadowOffset: number;
  shadowAngle: number;
  shadowBlur: number;
  transform: 'none' | 'arch' | 'wave' | 'angle' | 'circle';
  textEffect?: string;
  textShape?: string;
  effectOffset?: number;
  effectDirection?: number;
  rotation?: number;
  xOffset?: number;
  yOffset?: number;
  hidden?: boolean;
}

export interface PlacedSticker {
  id: string;
  url: string;
  x: number;
  y: number;
  width: number | string;
  height: number | string;
  nativeWidth?: number;
  nativeHeight?: number;
  side: 'front' | 'back' | 'left' | 'right';
  rotation?: number;
  isText?: boolean;
  text?: string;
  fontFamily?: string;
  color?: string;
  coloredUrl?: string;
  svgUrl?: string;
  textEffect?: string;
  textShape?: string;
  effectOffset?: number;
  effectDirection?: number; // angle in degrees
  effectBlur?: number;
  effectThickness?: number;
  effectColor?: string;
  opacity?: number;
  letterSpacing?: number;
  borderWidth?: number;
  borderColor?: string;
  shadowColor?: string;
  shadowOffset?: number;
  shadowBlur?: number;
  isTemplate?: boolean;
  templateId?: string;
  templateConfig?: TextFormatConfig[];
  templateColor?: string;
}

export interface CustomDesign {
  layouts?: Record<'front' | 'back' | 'leftSleeve' | 'rightSleeve' | 'left' | 'right', PlacedSticker[]>;
  printStyle?: string;
  previewImage?: string;
  layout2DPreview?: string;
  dataUrl?: string;
  previewImages?: Partial<Record<'front' | 'back' | 'left' | 'right', string>>;
  stickerOnlyImages?: Partial<Record<'front' | 'back' | 'left' | 'right', string>>;
  graphicUrl?: string; // AWS S3 style uploaded photo or custom vector
  graphicName?: string;
  scale?: number;
  positionY?: number;
  positionX?: number;
  opacity?: number;
  totalPrice?: number;
  designSignature?: string;
}

export interface OrderItem {
  product: Product;
  quantity: number;
  selectedColor: string;
  selectedSize: string;
  customDesign?: CustomDesign; // Track exact tailored parameters
}

export interface Order {
  id: string;
  customerName: string;
  customerEmail: string;
  phoneNumber: string;
  shippingAddress: string;
  items: OrderItem[];
  subtotal: number;
  discountApplied: number;
  total: number;
  couponCode?: string;
  paymentMethod: 'UPI_QR';
  transactionId: string; // Required for order creation as requested
  upiReceipt?: string;
  paymentVerified: boolean;
  status: 'Pending' | 'Approved' | 'Printing' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled'; // Custom status workflow
  trackingNumber?: string;
  date: string;
  notes?: string;
}

export interface User {
  email: string;
  name: string;
  role: 'Admin' | 'Customer';
}

export interface CartItem {
  product: Product;
  quantity: number;
  selectedColor: string;
  selectedSize: string;
  customDesign?: CustomDesign;
}

export interface Inquiry {
  id: string;
  name: string;
  email: string;
  apparelType: string;
  quantity: number;
  colorPreference: string;
  notes?: string;
  date: string;
}
