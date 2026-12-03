# Relationships and populate

Real data is connected. You either **embed** related data inside a document or **reference** it by id.

## Mental model

Embedding is **stapling** pages into the same file: one grab gets everything. Referencing is writing **"see file 42"**: no duplication, but someone must fetch file 42.

## Choosing

| Embed when | Reference when |
|---|---|
| data is read together | data is shared |
| it is small and bounded | it grows without limit |
| it belongs to one parent | it is queried on its own |

Documents have a 16 MB limit.

## References

```js
const postSchema = new mongoose.Schema({
  title: String,
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
});

const posts = await Post.find().populate('author', 'name').lean();
```

`populate` runs an extra query and replaces ids with documents. Select only the fields you need, never password hashes.

## One-to-many

Store the parent id on the **child** (`comment.postId`) and index it.

## Many-to-many

Arrays of ids when small; a separate join collection (for example `Enrollment`) when large or when the link has its own data.

## Cleanup

Deleting a parent doesn't delete children. Do it explicitly, or in a transaction.

## Common mistakes

- Ever-growing arrays inside a document.
- Populating inside a loop (N+1 queries).
- Populating whole user documents.
- Orphaned children after deletes.
- Missing indexes on reference fields.

## Interview questions

**1. Embedding vs referencing?**
Embed small, bounded data read together; reference shared or unbounded data.

**2. What does populate do?**
Replaces referenced ids with the documents by running additional queries.

**3. What is the N+1 problem?**
One query for a list followed by one query per item.

**4. How model many-to-many?**
Arrays of references or a join collection.

**5. What is the document size limit?**
16 MB.

## Key points

- Model around how data is read.
- Index reference fields.
- Populate selectively.
- Handle cascading deletes.
