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
  images: string[];
  colorImages?: Record<string, string[]>;
  colors: string[];
  colorHexes?: Record<string, string>;
  sizes: string[];
  available: boolean;
  isCustomizable?: boolean;
  patternUrl?: string;
  additionalInfo?: string;
  galleryImages?: string[];
  reviews?: Review[];
  quantity?: number;
  colorQuantity?: Record<string, number>;
  position?: number;
}

export interface Coupon {
  code: string;
  discountType: 'Percentage' | 'FixedAmount';
  value: number;
  isActive: boolean;
}

export interface CustomDesign {
  layouts?: Record<string, any[]>;
  printStyle?: string;
  previewImage?: string;
  layout2DPreview?: string;
  dataUrl?: string;
  previewImages?: Partial<Record<'front' | 'back' | 'left' | 'right', string>>;
  stickerOnlyImages?: Partial<Record<'front' | 'back' | 'left' | 'right', string>>;
  graphicUrl?: string;
  graphicName?: string;
  scale?: number;
  positionY?: number;
  positionX?: number;
  opacity?: number;
  totalPrice?: number;
}

export interface OrderItem {
  product: Product;
  quantity: number;
  selectedColor: string;
  selectedSize: string;
  customDesign?: CustomDesign;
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
  transactionId: string;
  upiReceipt?: string;
  paymentVerified: boolean;
  status: 'Pending' | 'Approved' | 'Printing' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled';
  trackingNumber?: string;
  date: string;
  notes?: string;
}
