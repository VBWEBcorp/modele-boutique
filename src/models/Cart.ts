import mongoose, { Schema, Document, Model } from "mongoose";
import type { ISelection } from "./Order";

export interface ICartItem {
  _id?: mongoose.Types.ObjectId;
  product: mongoose.Types.ObjectId;
  /** Clé stable des choix (« Taille=M|Couleur=Noir »), vide sans variante. */
  variantKey: string;
  selections: ISelection[];
  quantity: number;
}

export interface ICart extends Document {
  user?: mongoose.Types.ObjectId;
  sessionId?: string;
  email?: string; // pour la relance de panier abandonné
  items: ICartItem[];
  /**
   * Commande en attente de paiement créée depuis ce panier. Revenir sur la
   * page de paiement la met à jour au lieu d'en créer une nouvelle.
   */
  pendingOrder?: mongoose.Types.ObjectId;
  abandonedEmailSent: boolean;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const CartItemSchema = new Schema<ICartItem>(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    variantKey: { type: String, default: "" },
    selections: {
      type: [{ name: String, value: String, _id: false }],
      default: [],
    },
    quantity: { type: Number, required: true, min: 1, max: 99 },
  },
  { _id: true }
);

const CartSchema = new Schema<ICart>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User" },
    sessionId: { type: String },
    email: { type: String, lowercase: true },
    items: [CartItemSchema],
    pendingOrder: { type: Schema.Types.ObjectId, ref: "Order" },
    abandonedEmailSent: { type: Boolean, default: false },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 jours
    },
  },
  { timestamps: true }
);

CartSchema.index({ user: 1 }, { sparse: true });
CartSchema.index({ sessionId: 1 }, { sparse: true });
CartSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const Cart: Model<ICart> = mongoose.models.Cart || mongoose.model<ICart>("Cart", CartSchema);

export default Cart;
