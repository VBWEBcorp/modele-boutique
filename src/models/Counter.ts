import mongoose, { Schema, Model } from "mongoose";

/**
 * Compteurs atomiques (numéros de commande). Un numéro tiré au hasard sur
 * 4 chiffres par mois finit par sortir deux fois : la commande échoue alors
 * sur l'index unique, après que le client a rempli tout le formulaire.
 */
interface ICounter {
  _id: string;
  seq: number;
}

const CounterSchema = new Schema<ICounter>({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 },
});

const Counter: Model<ICounter> =
  mongoose.models.Counter || mongoose.model<ICounter>("Counter", CounterSchema);

export async function nextSequence(name: string): Promise<number> {
  const doc = await Counter.findOneAndUpdate(
    { _id: name },
    { $inc: { seq: 1 } },
    { upsert: true, new: true }
  ).lean();
  return doc!.seq;
}

export default Counter;
