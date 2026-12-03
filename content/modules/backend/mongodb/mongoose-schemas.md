# Mongoose schemas, models and validation

**Mongoose** adds structure to MongoDB: schemas, validation and convenient methods.

## Mental model

A schema is the **printed form** with labelled boxes and rules. A model is the **filing clerk** for that form: it creates, finds and updates documents and refuses badly filled ones.

## Connect and define

```js
await mongoose.connect(process.env.MONGO_URL);

const noteSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Title is required'], trim: true, maxlength: 100 },
    body: { type: String, default: '' },
    priority: { type: String, enum: ['low', 'high'], default: 'low' },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  },
  { timestamps: true },
);

export const Note = mongoose.model('Note', noteSchema);
```

## CRUD

```js
await Note.create({ title: 'Hi', userId });
await Note.find({ userId }).sort('-createdAt').limit(20).lean();
await Note.findOneAndUpdate({ _id: id, userId }, patch, { returnDocument: 'after', runValidators: true });
await Note.findOneAndDelete({ _id: id, userId });
```

Including `userId` in the filter stops users touching others' notes.

## Errors

`ValidationError` should become 400; `CastError` (bad id) 400; duplicate key (code 11000) 409. `unique` is an index, not a validator.

## lean and toJSON

`.lean()` returns plain objects, faster for reading. A `toJSON` transform can remove fields such as `passwordHash`.

## Common mistakes

- Updates without `runValidators`.
- Forgetting `await`.
- Treating `unique` as validation.
- Returning password hashes.
- Not filtering by owner.

## Interview questions

**1. What is a Mongoose schema?**
A definition of fields, types, defaults and validation for documents.

**2. Schema vs model?**
The schema describes shape; the model is the class used to query and save.

**3. What does lean do?**
Returns plain JavaScript objects without Mongoose document features.

**4. Do validators run on updates?**
Only if runValidators is set.

**5. How handle a duplicate key?**
Catch error code 11000 and answer 409.

## Key points

- Schema, then model.
- Validate on create and update.
- Scope queries by owner.
- Map database errors to status codes.
