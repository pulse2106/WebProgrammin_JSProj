# Interactive fiction
Create and play simple stories which comprises scenes connected by choices

## Project structure
node_modules


- frontend/ - frontend utilities etc...
 - static/ - css and assets
 - template/ - html
- backend/ - express js routes, db interaction and utility js files
- prisma/ - this is where prisma config points
    - schema.prisma
    - default_story.js
    - generated prisma data ...

- tests/ (if we have time for them)
- index.js - main app
- package.json
- package-lock.json
- prisma.config.mjs
- README.md


## Dev notes

### db philosophy & usage
The script accepts total freedom, so you should think of the logic and enforce the rules yourself.
All the functions return, but you don't have to save the result unless you need them. Functions are asynchronous, so use Promise syntax (.then(), .catch(), etc.)

---
If you want to exclude an optional argument, either don't pass anything or pass undefined.

E.g. if function accepts 4 arguments and you only want 1st and 3rd, you do:
func(arg1, undefined, arg3)

If you want only arg4:
func(undefined, undefined, undefined, arg4)

! These only work if all the arguments are optional, this is almost never the case

---
Scene's StoryId is automatically set when creating/editing a Story

Likewise, don't try setting choice fields on Scenes manually, instead create Choices and let them bind Scenes automatically. In other words, connect Scenes by manipulating Choices

---
Functions don't fail silently, so the errors need to be handled

---
You probably won't need all the functions. I suggest stories, scenes and choices are first edited in the browser and only written to the DB when we click "save". Like this, I think it's very challenging to edit things (would require calculating what's different between current DB and new state we want). It's much easier to erase it and create from the new data, which is the approach I suggest. But I would like to hear your take