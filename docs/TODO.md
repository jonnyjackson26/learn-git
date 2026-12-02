Your app is built from other people's code. React, Monaco, xterm and the rest are each released under a license, and MIT and Apache-2.0 have one condition: if you give people a copy of that code, you must include the original author's copyright line and license text with it. They're free to use, but they aren't public domain.

When you run npm run build, Vite squashes all those libraries into a few files in dist/. The license text from each library gets left out. If you put dist/ on a website or hand it to someone, you're distributing their code without their required notice.

The fix is to include one file listing every library you bundled, with its license text. That's called a third-party notices file.
How to make it:


npx license-checker --production --customPath
Or use generate-license-file. Either one reads node_modules and writes a text file with every dependency's license. Put that file next to the built app, for example as dist/THIRD-PARTY-NOTICES.txt, and link to it from an "About" or footer.








his first commit was differenta named and when he went to then etx level it switched to "first commit". he says he thought that was aglitch or smtnh, maybe make it so you cant contniue until the message matches what will be in next level



i say in level 6 "graph section" in source control panel, but its not even in it.

make it s owhen i say cource control panel or graph panel or seomthing, you can click on thr words and that secton highigiths

doesnt know why we have main "is there secondarys"

it says "safely stored in repo" in level 6, he doesnt know "where" its stored

the terminal is too small when he types git log. he doesnt know u can scroll up

he was hung up on "one line per commit" in --oneline


in the 3 step workflow, it says "running git add moves file here" - hes doing these a steps. like typed "git add" and enter.
and "git commit" and enter. i should say "when you ran..."
he thought that bc those were in ``, thats suposeed to be something he shoudld do

after "3 ste pworkflow", he comit menu.txt and notices hours.txt and locations.txt are untracked in the changes section but hes like "but i didnt change anything"

make it so you cant copy/paste things int oterminal so they have to type it outto learn it lol

i have "git add ." in its own line but it should be inline for better readability

. means "everything here" - wheres "here"

its eas yt oaccidentl stage a file you didnt mean - he asks "why wouldnt i want to stage all my files". maybe consider having a secret recipe.

he also staged in level 2 of unit 2 before the instructons told him to. thats redudant i have it twice.

when it says stage and commit both files, this is the first time he sees two commands, and doesnt know that you need to do one after the other. and like press enter halfway thru



i tell him to change sundays hours. i dont have the word "from" before the origonal. 

not clear about saving. 

UI for units 3-5: branch picker on the status bar (create + switch), diff view when you click a changed file in Source Control, and merge / stash / revert / reset. Then teach them in those levels like unit 2 does.

in level 4 or 7 - margarehtia is not spelled right

typed git restore menu.txt in the mesgae pane in source control



git restoring doesnt make the margahreita go back to 14, its still 1400. bug.


the note about delivery is not clear enough. we need to both remove lines and change and add.


lines starting with + were added and - were removed. he thinks at the top lines saying file names were added/removed.
define colors.


this is not built for mac

the .gitignore icon is weird in explorer

too wordy and confusing "add for each file add the path within" in gitignore

doesnt save the .gitignore file

"secret ingredient is gone from the list" but he sees it in the explorer. confusing






----


add a unit review after every unit. like you only ever create a repository once. you shuld have to do it again at the end of the unit - dont give them commands to run. have a "hint option" that knows that, if you havent created a git repo yet, the hint is "you need to create a repo". 
options for projects (cabelas gun show, restaurant)

maybe a floating help button at the bottom left (ai??)

idk if action is require,d but i can explain how the IDE is setup like source control panel is moved, etc




---

MONEY:
have evrything past unit 2 be paywalled

or have help/ai be in a pro plan

donations


---

make it mobile friendly.
analytics
A real README. Right now it's two lines. It needs a GIF of the app in use above the fold, the live link, a one-line pitch, a feature list and "how it works" (isomorphic-git and lightning-fs). Your npm run demos script can record the GIF.
Check the history before going public. Once the repo is public, every past commit is visible too. Check it for secrets, .env files and personal notes.
Third-party notices. This is already in your TODO.md. Do it before you share dist/ widely.
Link previews. Add Open Graph meta tags and a 1200×630 social image. LinkedIn, Slack, Discord and X all show a preview card, and a link without one looks broken.
Link github in the top by help and reset.
Shareable completion card: "I finished Unit 2 of Learn Git 🎉" with a link, made for LinkedIn. Students love posting these.
Links to a level: so teachers and Redditors can send people straight to the level that answers a question.
"Star on GitHub" button: helps the repo trend.
"Good first issue" labels: contributors become promoters.