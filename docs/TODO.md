Your app is built from other people's code. React, Monaco, xterm and the rest are each released under a license, and MIT and Apache-2.0 have one condition: if you give people a copy of that code, you must include the original author's copyright line and license text with it. They're free to use, but they aren't public domain.

When you run npm run build, Vite squashes all those libraries into a few files in dist/. The license text from each library gets left out. If you put dist/ on a website or hand it to someone, you're distributing their code without their required notice.

The fix is to include one file listing every library you bundled, with its license text. That's called a third-party notices file.
How to make it:


npx license-checker --production --customPath
Or use generate-license-file. Either one reads node_modules and writes a text file with every dependency's license. Put that file next to the built app, for example as dist/THIRD-PARTY-NOTICES.txt, and link to it from an "About" or footer.



SKYLER NOTES:
doesnt know diff ebtween git and github


trys to click "git init" in the goals section, not type in terminal.
and press enter ""  in level 1, not clear enough



level 2 we say ".git direcotry" not .git folder

it says "source control panel" skyler said thats clear but i dont really think so

when we first got to level 2, there was no action required. so he instantly wanted to click next without reading level 2's text.


Continue with a capital c is not allowed - but this is fine

i say "click plus" button. but hats hidden till u hover it. so maybe add a screenshot. skyler also menitoned that theres two plus buttons (one for stage all), and would have clicked this one. 


he prefers terminal over UI becauses hes used to VS code that doesnt usually have the soure control panel up like i have it here

understands what a commit is from reading it
have gifs/pictures tho to help understand things, like commits

add a button t that copies and paste things in "git commit -m ''"

add a new tab along with instructoins like "definitons" and it will say definits

it says "go to soure control panel and enter 'a message'" - he doesnt know what message


skyler didnt know that "first commit" WAS Tthe message. he thinkgs message "git commit -m "


doesnt know if you should put " " in the UI his first commit was " "first commot" "

undo/redo a tt the top below reset. he accidently minizmed the graph tab and didnt know what it was so he wante to redo


his first commit was differenta named and when he went to then etx level it switched to "first commit". he says he thought that was aglitch or smtnh, maybe make it so you cant contniue until the message matches what will be in next level


if you want to learn the UI only, you should be able to miminize the terminal. or have a close button. the backspace "clear" button he thought was close terminal

Add sections for UI vs in Terminal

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


when u click "continue" youre at the same hieght, at the bottom. going to a new level should scroll you up


i tell him to change sundays hours. i dont have the word "from" before the origonal. 

not clear about saving. 
theres a bug when editing files. when you go to hours.txt and edit, then go back, it bring syou back to the orignal state of the file

you only get told or options to do things in the UI in the first fwe levels. after that, I complteyl forget about the UI and only do terminal isntructions

in level 4 or 7 - margarehtia is not spelled right

typed git restore menu.txt in the mesgae pane in source control

and undo an unwanted edit page doesnt have UI instructions, only terminal

git restoring doesnt make the margahreita go back to 14, its still 1400. bug.


the note about delivery is not clear enough. we need to both remove lines and change and add.


lines starting with + were added and - were removed. he thinks at the top lines saying file names were added/removed.
define colors.

in the gitingore lesson, he tris typing gitignore in the terminal
doesnt kow what "explorer" is. or "root" is

this is not built for mac

the .gitignore icon is weird in explorer

too wordy and confusing "add for each file add the path within" in gitignore

doesnt save the .gitignore file

"secret ingredient is gone from the list" but he sees it in the explorer. confusing






----


add a unit review after every unit. like you only ever create a repository once. you shuld have to do it again at the end of the unit - dont give them commands to run. have a "hint option" that knows that, if you havent created a git repo yet, the hint is "you need to create a repo". 
options for projects (cabelas gun show, restaurant)

tour of IDE
maybe a floating help button at the bottom left (ai??)
or type "tour" or "help" in terminal at any point

idk if action is require,d but i can explain how the IDE is setup like source control panel is moved, etc

keep dark mode




---

MONEY:
have evrything past unit 2 be paywalled

or have help/ai be in a pro plan

donations