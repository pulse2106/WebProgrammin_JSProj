# Interactive fiction
Create and play simple stories which comprises scenes connected by choices

## How to run
1. Install the app and make sure you have npm/node installed
2. At the root directory run `npm run setup` to initialize the database
3. Run `npm run start` to start the server
4. Open `/frontend/menu.html` in the browser of choice
5. Navigate the menu to create, edit or play stories


## Project structure overview
node_modules

- frontend/
  - scripts/ - client side js
  - static/ - css and assets
  - template/ - html
- backend/ - express js routes, db interaction and utility js files
  - routes/
  - db_operations.js
  - db_client.js
  - errors.js
  - index.js - the server
- prisma/ - this is where prisma config points
  - migrations/
  - schema.prisma
  - seed.js
  - generated prisma data ...

- tests/
- package.json
- package-lock.json
- prisma.config.mjs
- README.md

## Artem

- Frontend templates (most of it)
- Frontend scripts and css (except for the later ends of root.css and story_edit.js and toast.js)
- Backend db_operatons.js and routes touch up
- schema.prisma
- seed.js

## Success

- Routes and errors
- index.js (server)
- story_edit.js for edting stories
- final touchups on frontend formatting
- test files
