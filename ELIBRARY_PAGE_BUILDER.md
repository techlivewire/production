# eLibrary reusable landing-page builder

## What changed
- `/elibrary` is now the published eLibrary home landing page.
- `/elibrary/search` is the existing catalogue/search experience.
- `/elibrary/:id` remains the existing book/resource detail route.
- `/elibrary/page/:slug` renders additional published landing pages.
- `/admin/elibrary/pages` manages landing pages for the current tenant.
- Pages can be created, edited, duplicated (as independent draft copies), published, unpublished, and deleted. The main page cannot be deleted.
- Page records are stored in the new `elibrarypages` MongoDB collection, scoped by `tenantId`.
- Existing eLibrary item records and their schema are not migrated or rewritten.

## First use
1. Deploy the updated project.
2. Sign in with an existing admin account.
3. Open `/admin/elibrary/pages`.
4. The first visit creates a default editable home page for the resolved tenant if one does not exist.
5. Edit the hero and section JSON. Set status to Published and keep "main eLibrary landing page" checked for the `/elibrary` home page.
6. Create more pages from the same editor. Additional published pages use `/elibrary/page/<slug>`.

## Section JSON format
Each section supports:
- `type`: `intro`, `categories`, `featured`, `custom`, or `cta`
- `key`, `eyebrow`, `heading`, `description`, `image`
- `buttonText`, `buttonUrl`, `visible`
- `cards`: array of `{ title, description, image, link, label }`

The `featured` section automatically displays up to four existing catalogue items marked `isFeatured` when no manual cards are configured.

## Operational notes
- The application must already have its normal `MONGO_URI`, `SESSION_SECRET`, and existing tenant configuration set in the hosting environment.
- Mongoose creates the new collection and indexes automatically after the model is loaded and the database is connected.
- Image fields accept safe HTTP(S) URLs or site-relative paths such as `/uploads/example.jpg`. This version uses image URLs/paths rather than adding a new upload workflow.
- Back up the database before deploying any production code change, even though this feature adds a collection and does not intentionally alter existing catalogue records.
