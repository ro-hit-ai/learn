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

## Hooks: pre and post

Mongoose has its own middleware, called **hooks**: functions that run before (`pre`) or after (`post`) an operation such as `save`. The classic use is hashing a password inside the model, so no route can forget to:

```js
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 8, select: false },
});

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;        // only when the password changed
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.post('save', function (doc) {
  console.log('saved user', doc.email);            // runs after the write succeeded
});

userSchema.methods.checkPassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

export const User = mongoose.model('User', userSchema);
```

```js
const user = await User.create({ email: 'Ada@Example.com', password: 'correct horse' });
user.password;   // '$2b$12$...' (60 characters), never the plain text

// at login: select: false hides the field, so ask for it
const found = await User.findOne({ email: 'ada@example.com' }).select('+password');
await found.checkPassword('correct horse');   // true
```

- Use `function`, not an arrow function: inside a hook, `this` is the document.
- The `isModified` check stops an already-hashed password being hashed again when you save another change, such as a new email.
- In Mongoose 9 an async hook simply returns or throws. Older tutorials write `function (next)` and call `next()`; in Mongoose 9 that first argument is no longer a function.
- **Save hooks run only on `save()` and `create()`.** `updateOne`, `findOneAndUpdate` and `findByIdAndUpdate` skip them. Tested: `User.updateOne({ _id }, { password: 'plain text now' })` stored the plain text. To change a password, load the user, set the field and call `save()`.

The password hashing lesson hashes in the route and stores `passwordHash`; a hook is the same idea moved into the model. Use one approach, not both.

## Where the code goes: routes, controllers, services, models

Once Mongoose replaces the array, one route file starts mixing HTTP, rules and queries. Larger Express apps split it into four layers, each with one job:

| Layer | Job | Uses |
|---|---|---|
| routes | method + path + middleware, then a controller | Express |
| controllers | read `req`, call a service, send `res` | Express |
| services | the business rules | models; never `req` or `res` |
| models | schema and database access | Mongoose |

```js
// routes/notes.js
router.get('/', notes.list);
router.post('/', validate(noteSchema), notes.create);

// controllers/notes.js
export const list = async (req, res) => res.json(await noteService.list(req.userId));
export const create = async (req, res) =>
  res.status(201).json(await noteService.create(req.userId, req.body));

// services/noteService.js
export async function create(userId, data) {
  if ((await Note.countDocuments({ userId })) >= 500) throw new AppError(409, 'Note limit reached');
  return Note.create({ ...data, userId });
}
export const list = (userId) => Note.find({ userId }).sort('-createdAt').lean();

// models/Note.js: the schema at the top of this lesson
```

The 500-note rule lives in one place, the service can be tested without HTTP, and each controller stays a few lines. This app's `server/src` uses exactly this layout. For a tiny API it is overkill: split when a file starts doing two jobs.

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
