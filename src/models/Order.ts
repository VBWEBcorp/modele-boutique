import mongoose, { Schema, Document, Model } from "mongoose";

/** Choix fait sur une dimension de variante (ex. Taille : M). */
export interface ISelection {
  name: string;
  value: string;
}

export interface IOrderItem {
  product: mongoose.Types.ObjectId;
  name: string;
  slug?: string;
  image?: string;
  /** Libellé lisible des choix (« Taille : M »), repris tel quel partout. */
  variant?: string;
  selections: ISelection[];
  sku?: string;
  quantity: number;
  unitPrice: number; // centimes, variante comprise
}

export interface IOrderAddress {
  name: string;
  street: string;
  city: string;
  zip: string;
  country: string;
  phone?: string;
}

export interface IPickupPoint {
  id: string;
  name: string;
  street: string;
  city: string;
  zip: string;
  country: string;
  carrier: "mondialrelay";
}

export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";
export type FulfillmentStatus = "pending" | "processing" | "shipped" | "delivered" | "returned";

export interface IOrder extends Document {
  orderNumber: string;
  /** E-mail de la commande : source de vérité, compte client ou non. */
  email: string;
  /** Compte client rattaché, s'il existe. Une commande invité n'en a pas. */
  user?: mongoose.Types.ObjectId;
  items: IOrderItem[];
  subtotal: number;
  shippingCost: number;
  discount: number;
  tax: number;
  total: number;
  promoCode?: mongoose.Types.ObjectId;
  promoCodeLabel?: string;
  shippingAddress: IOrderAddress;
  billingAddress: IOrderAddress;
  shippingMethod: "home" | "pickup";
  pickupPoint?: IPickupPoint;
  paymentMethod: "stripe";
  paymentId?: string;
  paymentStatus: PaymentStatus;
  paidAt?: Date;
  fulfillmentStatus: FulfillmentStatus;
  tracking?: {
    carrier?: string;
    trackingNumber?: string;
    trackingUrl?: string;
  };
  sendcloudParcelId?: string;
  invoiceNumber?: string;
  invoiceIssuedAt?: Date;
  notes?: string;
  /** Consentement à la newsletter donné pendant la commande. */
  marketingConsent?: boolean;
  timeline: {
    action: string;
    details?: string;
    user?: mongoose.Types.ObjectId;
    date: Date;
  }[];
  createdAt: Date;
  updatedAt: Date;
}

const SelectionSchema = new Schema<ISelection>(
  { name: { type: String, required: true }, value: { type: String, required: true } },
  { _id: false }
);

const OrderItemSchema = new Schema<IOrderItem>(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    name: { type: String, required: true },
    slug: { type: String },
    image: { type: String },
    variant: { type: String },
    selections: { type: [SelectionSchema], default: [] },
    sku: { type: String },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const OrderAddressSchema = new Schema<IOrderAddress>(
  {
    name: { type: String, required: true },
    street: { type: String, required: true },
    city: { type: String, required: true },
    zip: { type: String, required: true },
    country: { type: String, required: true, default: "FR" },
    phone: { type: String },
  },
  { _id: false }
);

const PickupPointSchema = new Schema<IPickupPoint>(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    street: { type: String, required: true },
    city: { type: String, required: true },
    zip: { type: String, required: true },
    country: { type: String, required: true, default: "FR" },
    carrier: { type: String, enum: ["mondialrelay"], required: true },
  },
  { _id: false }
);

const OrderSchema = new Schema<IOrder>(
  {
    orderNumber: { type: String, required: true, unique: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    user: { type: Schema.Types.ObjectId, ref: "User" },
    items: [OrderItemSchema],
    subtotal: { type: Number, required: true, min: 0 },
    shippingCost: { type: Number, required: true, default: 0, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    tax: { type: Number, default: 0, min: 0 },
    total: { type: Number, required: true, min: 0 },
    promoCode: { type: Schema.Types.ObjectId, ref: "PromoCode" },
    promoCodeLabel: { type: String },
    shippingAddress: { type: OrderAddressSchema, required: true },
    billingAddress: { type: OrderAddressSchema, required: true },
    shippingMethod: {
      type: String,
      enum: ["home", "pickup"],
      default: "home",
      required: true,
    },
    pickupPoint: { type: PickupPointSchema },
    paymentMethod: { type: String, enum: ["stripe"], default: "stripe", required: true },
    paymentId: { type: String },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
    },
    paidAt: { type: Date },
    fulfillmentStatus: {
      type: String,
      enum: ["pending", "processing", "shipped", "delivered", "returned"],
      default: "pending",
    },
    tracking: {
      carrier: { type: String },
      trackingNumber: { type: String },
      trackingUrl: { type: String },
    },
    sendcloudParcelId: { type: String },
    invoiceNumber: { type: String, index: true },
    invoiceIssuedAt: { type: Date },
    notes: { type: String },
    marketingConsent: { type: Boolean, default: false },
    timeline: [
      {
        action: { type: String, required: true },
        details: { type: String },
        user: { type: Schema.Types.ObjectId, ref: "User" },
        date: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

OrderSchema.index({ email: 1, createdAt: -1 });
OrderSchema.index({ user: 1, createdAt: -1 });
OrderSchema.index({ paymentId: 1 });
OrderSchema.index({ paymentStatus: 1 });
OrderSchema.index({ fulfillmentStatus: 1 });
OrderSchema.index({ createdAt: -1 });

const Order: Model<IOrder> =
  mongoose.models.Order || mongoose.model<IOrder>("Order", OrderSchema);

export default Order;
