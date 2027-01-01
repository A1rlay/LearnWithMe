/**
 * Fills the Programming subject for the pilot: 6 sections, 14 quizzes and the expert's roadmap.
 * Run math-programming.ts first (it creates the subject, its skills and the warm-up quiz).
 * Idempotent: it only creates what is missing and never changes a quiz, section or step that is already there.
 * Two exceptions, both on the warm-up quiz: it gets a section if it has none, and its code gets ``` fences
 * where the prompt is still word for word the original.
 *   DATABASE_URL=… DATABASE_URL_UNPOOLED=… EXPERT_USERNAME=shrimpo npx tsx prisma/content/programming-course.ts
 */
import { PrismaClient, type QMQuestionType } from "@prisma/client";

type Q = { type: QMQuestionType; prompt: string; hint?: string; data: object };
type Skill = "Programming basics" | "Logic & conditions" | "Loops" | "Debugging" | "Web basics";
type Quiz = { title: string; level: string; description: string; instructions: string; skills: Skill[]; questions: Q[] };
type SectionSpec = { name: string; description: string; stage: string; note: string; quizzes: Quiz[] };

const WARM_UP = "Warm-up: how code thinks";

const mc = (prompt: string, options: string[], correctIndex: number, hint: string): Q => ({
  type: "MULTIPLE_OPTION",
  prompt,
  hint,
  data: { options, correctIndex },
});
/** A question about a piece of code. */
const code = (question: string, source: string, options: string[], correctIndex: number, hint: string): Q =>
  mc(`${question}\n\n\`\`\`\n${source}\n\`\`\``, options, correctIndex, hint);
const match = (prompt: string, pairs: [string, string][], hint: string): Q => ({
  type: "MATCHER",
  prompt,
  hint,
  data: { pairs: pairs.map(([left, right]) => ({ left, right })) },
});
/** groups: category name -> its items. */
const sort = (prompt: string, groups: Record<string, string[]>, hint: string): Q => ({
  type: "CLASSIFIER",
  prompt,
  hint,
  data: {
    categories: Object.keys(groups),
    items: Object.values(groups).flatMap((items, categoryIndex) => items.map((text) => ({ text, categoryIndex }))),
  },
});

const PRINTS = "What does this print?";

export const SECTIONS: SectionSpec[] = [
  {
    name: "First steps",
    description: "Names, text and numbers: the pieces every program is made of.",
    stage: "Foundations",
    note: "Start here, even if you've seen some code before. Type every example yourself instead of copying it.",
    quizzes: [
      {
        title: "Names and values",
        level: "Beginner",
        description: "Store a value, give it a good name, and follow how it changes.",
        instructions: "Read the code from top to bottom and keep track of each name on paper. That is what the computer does too.",
        skills: ["Programming basics"],
        questions: [
          code(PRINTS, "name = \"Ana\"\nprint(name)", ["name", "\"Ana\"", "Ana", "An error"], 2, "Without quotes, `name` means “the value stored under this name”."),
          code(PRINTS, "a = 3\nb = a\na = 10\nprint(b)", ["3", "10", "13", "a"], 0, "`b = a` copies the value that `a` has at that moment."),
          mc("Which line stores the number 20 under the name `age`?", ["`20 = age`", "`age == 20`", "`age: 20`", "`age = 20`"], 3, "The name goes on the left and the value on the right, with one equals sign."),
          code(PRINTS, "score = 10\nscore = score + 5\nscore = score * 2\nprint(score)", ["20", "30", "25", "10"], 1, "Work out one line at a time: first 10 + 5, then double it."),
          mc("Which of these is the clearest name for the number of students in a class?", ["`x`", "`student_count`", "`data2`", "`the_number`"], 1, "A good name tells the reader what the value means."),
          sort("Which names does Python accept for a variable?", { "Works": ["total", "user_2", "first_name"], "Doesn't work": ["2nd_user", "first name", "class"] }, "A name can't start with a digit, can't have spaces, and can't be a word Python already uses."),
        ],
      },
      {
        title: "Working with text",
        level: "Beginner",
        description: "Join text, measure it, and put values inside a sentence.",
        instructions: "Text in code is called a string and lives between quotes. Watch the spaces: the computer only prints the ones you write.",
        skills: ["Programming basics"],
        questions: [
          code(PRINTS, "print(\"Hello\" + \"World\")", ["Hello World", "HelloWorld", "Hello + World", "An error"], 1, "`+` joins the two strings exactly as they are."),
          code(PRINTS, "print(\"5\" + \"5\")", ["10", "An error", "5 5", "55"], 3, "With quotes around them, these are text and not numbers."),
          code(PRINTS, "word = \"shrimp\"\nprint(len(word))", ["6", "shrimp", "5", "word"], 0, "`len` counts the characters."),
          code(PRINTS, "word = \"python\"\nprint(word[0])", ["python", "y", "p", "0"], 2, "Positions start at 0, not at 1."),
          code(PRINTS, "name = \"Leo\"\nage = 15\nprint(f\"{name} is {age}\")", ["{name} is {age}", "Leo is 15", "name is age", "Leo is age"], 1, "The `f` before the quotes swaps each `{ }` for the value of that name."),
          match("Match each piece of code to its result.", [
            ["\"hi\".upper()", "HI"],
            ["\"HI\".lower()", "hi"],
            ["\"ha\" * 3", "hahaha"],
            ["len(\"hi\")", "2"],
          ], "`*` with a string repeats it."),
        ],
      },
      {
        title: "Numbers and input",
        level: "Beginner",
        description: "Do maths in code and turn what a person types into a number.",
        instructions: "No calculator needed. If a symbol looks new, use the hint and then try it in Python yourself.",
        skills: ["Programming basics"],
        questions: [
          code(PRINTS, "print(2 + 3 * 4)", ["20", "24", "14", "9"], 2, "Multiplication goes before addition, like in maths class."),
          code(PRINTS, "print(7 // 2)", ["3", "3.5", "4", "1"], 0, "`//` divides and throws away the decimal part."),
          code(PRINTS, "print(10 % 3)", ["3", "0.3", "30", "1"], 3, "`%` gives what is left over after dividing: 3 fits three times in 10."),
          mc("A person types 12 in `input()`. What does your program get?", ["The number 12", "The text \"12\"", "An error", "True"], 1, "`input()` always gives you the same type, no matter what was typed."),
          code("The person types 4. What does this print?", "n = input()\nprint(int(n) + 1)", ["41", "n + 1", "5", "4 1"], 2, "`int( )` turns the text into a whole number before adding."),
          match("Match each symbol to what it does.", [
            ["**", "Power: 2 to the 3rd"],
            ["%", "What is left after dividing"],
            ["//", "Divide, without decimals"],
            ["/", "Divide, with decimals"],
          ], "Try `7 / 2`, `7 // 2` and `7 % 2` and compare."),
        ],
      },
    ],
  },
  {
    name: "Making decisions",
    description: "Ask yes or no questions in code and run different lines depending on the answer.",
    stage: "Foundations",
    note: "Say each condition out loud as a question with a yes or no answer. If you can't, the code is too complicated.",
    quizzes: [
      {
        title: "True or false?",
        level: "Beginner",
        description: "Compare values and combine questions with and, or and not.",
        instructions: "Every question here ends in True or False. Work out the small parts first, then put them together.",
        skills: ["Logic & conditions"],
        questions: [
          code(PRINTS, "print(5 > 5)", ["True", "False", "5", "An error"], 1, "Is 5 more than 5?"),
          mc("How do you ask “is x equal to 3?”", ["`x = 3`", "`x equals 3`", "`x => 3`", "`x == 3`"], 3, "One equals sign stores a value. Asking needs a different one."),
          code(PRINTS, "age = 16\nprint(age >= 13 and age < 18)", ["True", "False", "16", "13"], 0, "Check both sides. `and` needs both to be True."),
          code(PRINTS, "raining = False\ncold = True\nprint(raining or cold)", ["False", "raining", "True", "An error"], 2, "`or` only needs one side to be True."),
          code(PRINTS, "tired = False\nprint(not tired)", ["False", "True", "tired", "not False"], 1, "`not` turns the answer around."),
          sort("When x is 10, which are True and which are False?", { "True": ["x > 5", "x != 3", "x <= 10"], "False": ["x == 1", "x < 10", "x >= 11"] }, "`!=` means “is not equal to”."),
        ],
      },
      {
        title: "Choosing a path",
        level: "Beginner",
        description: "if, elif and else: run only the lines that fit.",
        instructions: "Python checks the conditions from top to bottom and takes the first one that is True. It skips the rest.",
        skills: ["Logic & conditions", "Programming basics"],
        questions: [
          code(PRINTS, "temp = 30\nif temp > 25:\n    print(\"hot\")\nelse:\n    print(\"cool\")", ["hot", "cool", "hot cool", "30"], 0, "Only one of the two paths runs."),
          code(PRINTS, "grade = 85\nif grade >= 90:\n    print(\"A\")\nelif grade >= 80:\n    print(\"B\")\nelif grade >= 70:\n    print(\"C\")", ["A", "B C", "B", "C"], 2, "85 is also more than 70, but Python stops at the first match."),
          code(PRINTS, "x = 2\nif x > 5:\n    print(\"big\")\nprint(\"done\")", ["big done", "big", "Nothing", "done"], 3, "Look at the spaces: which line is inside the `if`, and which one isn't?"),
          code(PRINTS, "n = 7\nif n % 2 == 0:\n    print(\"even\")\nelse:\n    print(\"odd\")", ["even", "odd", "7", "1"], 1, "`n % 2` is what is left after dividing by 2."),
          mc("How does Python know which lines belong to an `if`?", ["They are on the same line", "They end with a full stop", "They are indented: moved to the right with spaces", "They are between quotes"], 2, "Look at how the lines under an `if` are written in the other questions."),
          code("A ticket is free for people under 5 or over 64. Which condition is right?", "if ____:\n    print(\"free\")", ["`age < 5 or age > 64`", "`age < 5 and age > 64`", "`age > 5 or age < 64`", "`age == 5 or 64`"], 0, "Can one person be under 5 and over 64 at the same time?"),
        ],
      },
    ],
  },
  {
    name: "Repeating things",
    description: "Loops: write the work once and let the computer do it many times.",
    stage: "Foundations",
    note: "Loops feel strange at first for almost everyone. Go through them one turn at a time and write down every value.",
    quizzes: [
      {
        title: "Counting with for",
        level: "Beginner",
        description: "Use for and range to repeat something a known number of times.",
        instructions: "The answers show the printed values in one row to save space. For each loop, ask: where does it start, and where does it stop?",
        skills: ["Loops"],
        questions: [
          code(PRINTS, "for i in range(4):\n    print(i)", ["1 2 3 4", "0 1 2 3", "0 1 2 3 4", "4"], 1, "`range(4)` gives four numbers and starts at 0."),
          code(PRINTS, "for i in range(2, 6):\n    print(i)", ["2 3 4 5 6", "2 6", "3 4 5 6", "2 3 4 5"], 3, "It starts at the first number and stops before the second."),
          code(PRINTS, "total = 0\nfor n in range(1, 4):\n    total = total + n\nprint(total)", ["6", "3", "10", "1 3 6"], 0, "Add 1, then 2, then 3. The `print` is outside the loop."),
          code("How many times does this print “hi”?", "for i in range(3):\n    print(\"hi\")\n    print(\"hi\")", ["3", "2", "6", "5"], 2, "Two lines are inside the loop, and the loop runs three times."),
          code(PRINTS, "for letter in \"cat\":\n    print(letter)", ["cat", "c a t", "0 1 2", "letter"], 1, "A loop can walk over the characters of a string."),
          code(PRINTS, "for i in range(0, 10, 3):\n    print(i)", ["0 3 6 9", "0 10 3", "3 6 9", "0 1 2"], 0, "The third number is the size of each jump."),
        ],
      },
      {
        title: "While: keep going until it's done",
        level: "Beginner",
        description: "Repeat as long as something is true, and know how to stop.",
        instructions: "Use a while loop when you don't know how many turns you need. Always find the line that makes it end.",
        skills: ["Loops", "Logic & conditions"],
        questions: [
          code(PRINTS, "n = 3\nwhile n > 0:\n    print(n)\n    n = n - 1", ["3 2 1 0", "1 2 3", "3 2 1", "3"], 2, "When n reaches 0, is `n > 0` still True?"),
          code("What happens when you run this?", "n = 1\nwhile n < 5:\n    print(n)", ["It prints 1 2 3 4", "It prints 1 once", "It prints nothing", "It prints 1 forever"], 3, "Which line changes `n`?"),
          code(PRINTS, "n = 10\nwhile n < 5:\n    print(n)\nprint(\"end\")", ["end", "10 end", "Nothing", "10"], 0, "The condition is checked before the first turn."),
          code(PRINTS, "for i in range(5):\n    if i == 3:\n        break\n    print(i)", ["0 1 2 3", "0 1 2", "0 1 2 4", "3"], 1, "`break` leaves the loop right away."),
          code(PRINTS, "for i in range(4):\n    if i == 2:\n        continue\n    print(i)", ["0 1", "2", "0 1 3", "0 1 2 3"], 2, "`continue` skips the rest of this turn and goes to the next one."),
          sort("Which loop fits each job better?", { "for": ["Print the numbers 1 to 10", "Visit every name in a list"], "while": ["Ask until the password is right", "Play until the player has no lives"] }, "Do you know the number of turns before you start?"),
        ],
      },
    ],
  },
  {
    name: "Lists and functions",
    description: "Keep many values together and give a name to a piece of work so you can reuse it.",
    stage: "Building up",
    note: "This is where small programs start to feel like real ones. Ask me for a mini project when you finish this step.",
    quizzes: [
      {
        title: "Many values, one list",
        level: "Intermediate",
        description: "Make a list, take things out of it, and change it.",
        instructions: "Draw the list as a row of boxes and number them from 0. It makes every question easier.",
        skills: ["Programming basics", "Loops"],
        questions: [
          code(PRINTS, "fruits = [\"apple\", \"pear\", \"fig\"]\nprint(fruits[1])", ["apple", "fig", "1", "pear"], 3, "The first box is number 0."),
          code(PRINTS, "nums = [4, 8]\nnums.append(15)\nprint(len(nums))", ["3", "2", "15", "27"], 0, "`append` adds one thing to the end. `len` counts how many there are."),
          code(PRINTS, "nums = [5, 6, 7]\nprint(nums[-1])", ["5", "7", "An error", "-1"], 1, "Negative positions count from the end."),
          code(PRINTS, "nums = [1, 2, 3]\nnums[0] = 9\nprint(nums)", ["[1, 2, 3]", "[1, 2, 3, 9]", "[9, 2, 3]", "9"], 2, "This changes what is in box 0."),
          code(PRINTS, "prices = [3, 10, 6]\nbiggest = prices[0]\nfor p in prices:\n    if p > biggest:\n        biggest = p\nprint(biggest)", ["3", "10", "6", "19"], 1, "Follow `biggest` on each turn: it only changes when a larger number appears."),
          code("What happens when you run this?", "nums = [1, 2, 3]\nprint(nums[3])", ["It prints 3", "It prints 0", "It prints nothing", "It stops with an error"], 3, "Which box numbers does a list of three have?"),
        ],
      },
      {
        title: "Functions: name it once, use it often",
        level: "Intermediate",
        description: "Write a function, give it values, and use what it gives back.",
        instructions: "A function does nothing until someone calls it. Find the call first, then go and read the function.",
        skills: ["Programming basics"],
        questions: [
          code(PRINTS, "def double(n):\n    return n * 2\n\nprint(double(4))", ["4", "8", "n * 2", "44"], 1, "Put 4 in the place of `n`."),
          code(PRINTS, "def hello():\n    print(\"hi\")\n\nprint(\"bye\")", ["hi bye", "hi", "Nothing", "bye"], 3, "Is `hello()` called anywhere?"),
          code(PRINTS, "def add(a, b):\n    return a + b\n\nx = add(2, 3)\nprint(add(x, 10))", ["15", "5", "23", "13"], 0, "Work out x first. Then it is used in the second call."),
          code(PRINTS, "def check(n):\n    if n > 10:\n        return \"big\"\n    return \"small\"\n\nprint(check(50))", ["small", "big small", "big", "50"], 2, "`return` ends the function right there."),
          code(PRINTS, "def add(a, b):\n    a + b\n\nprint(add(2, 3))", ["5", "None", "2 3", "An error"], 1, "The function works out the sum, but does it give it back?"),
          match("Match each word to its meaning.", [
            ["def", "Starts a new function"],
            ["return", "Gives a value back"],
            ["Parameter", "Name for a value it receives"],
            ["Call", "Run the function"],
          ], "In `def double(n)`, n is the one that receives a value."),
        ],
      },
      {
        title: "Look it up: dictionaries",
        level: "Intermediate",
        description: "Store values under a key, like a phone book.",
        instructions: "A list finds things by position. A dictionary finds them by key, which is usually a word.",
        skills: ["Programming basics", "Loops"],
        questions: [
          code(PRINTS, "ages = {\"Ana\": 15, \"Leo\": 17}\nprint(ages[\"Leo\"])", ["Leo", "15", "17", "An error"], 2, "You give the key and get its value."),
          code(PRINTS, "stock = {\"pen\": 2}\nstock[\"pen\"] = stock[\"pen\"] + 3\nprint(stock[\"pen\"])", ["5", "2", "3", "23"], 0, "Read the old value, add 3, and store it under the same key."),
          code(PRINTS, "stock = {\"pen\": 2}\nstock[\"book\"] = 1\nprint(len(stock))", ["1", "3", "An error", "2"], 3, "Writing to a new key adds it."),
          code("What happens when you run this?", "ages = {\"Ana\": 15}\nprint(ages[\"Leo\"])", ["It prints None", "It stops with an error", "It prints 0", "It prints 15"], 1, "There is no key `\"Leo\"`, and the square brackets need it to exist."),
          code(PRINTS, "ages = {\"Ana\": 15}\nprint(ages.get(\"Leo\", 0))", ["0", "None", "An error", "15"], 0, "The second value in `get` is used when the key isn't there."),
          sort("Would you use a list or a dictionary?", { "List": ["Steps of a recipe, in order", "The last 10 scores"], "Dictionary": ["A price for each product name", "An email for each username"] }, "Do you look things up by their order, or by a name?"),
        ],
      },
    ],
  },
  {
    name: "Finding bugs",
    description: "Read error messages without panic and hunt down code that gives the wrong answer.",
    stage: "Building up",
    note: "Everybody writes bugs, me included. What matters is having a calm way to find them.",
    quizzes: [
      {
        title: "Reading error messages",
        level: "Intermediate",
        description: "Error messages tell you what went wrong and where. Learn to use them.",
        instructions: "In Python, read the last line of the error first: it has the type and the reason. Then look at the line number.",
        skills: ["Debugging"],
        questions: [
          code("Python stops with: `NameError: name 'mesage' is not defined`. What's wrong?", "message = \"hi\"\nprint(mesage)", ["The quotes are missing", "`print` is spelled wrong", "The name is spelled differently in the two lines", "A string can't be printed"], 2, "Compare the name letter by letter."),
          code("Python stops with: `TypeError: can only concatenate str (not \"int\") to str`. Which fix works?", "age = 15\nprint(\"Age: \" + age)", ["`print(\"Age: \" + str(age))`", "`print(\"Age: \" + \"age\")`", "`print(\"Age: \" - age)`", "`print(Age: + age)`"], 0, "Text can only be joined with text, so turn the number into text."),
          code("Which line has the mistake?", "1  x = 5\n2  if x > 3\n3      print(\"big\")\n4  print(\"done\")", ["Line 1", "Line 2", "Line 3", "Line 4"], 1, "What does every `if` line end with?"),
          mc("You see `line 12` in an error message. What does it tell you?", ["There are 12 errors", "The program ran 12 times", "You have to delete line 12", "Python noticed the problem at line 12"], 3, "The real cause can be there or a little before it."),
          code("Python stops with: `ValueError: invalid literal for int() with base 10: 'ten'`. What happened?", "n = int(input())", ["The person typed a number that is too big", "The person typed a word where a number was needed", "`int` doesn't exist", "`input` needs a question"], 1, "Look at the last word of the message: that is what `int` got."),
          match("Match each error to its usual cause.", [
            ["NameError", "A name that doesn't exist"],
            ["IndexError", "A list position that doesn't exist"],
            ["KeyError", "A missing dictionary key"],
            ["SyntaxError", "Code that Python can't read"],
          ], "The first word of each error is a good clue."),
        ],
      },
      {
        title: "It runs, but it's wrong",
        level: "Intermediate",
        description: "No error message, just a wrong answer. Find out why.",
        instructions: "First say what the code should do. Then follow it line by line and find the first moment it does something else.",
        skills: ["Debugging", "Loops", "Logic & conditions"],
        questions: [
          code("This should print the sum, 6. It prints 3. What's the fix?", "total = 0\nfor n in [1, 2, 3]:\n    total = n\nprint(total)", ["`total = total + n`", "`total = 3`", "`for n in [3, 2, 1]:`", "`print(n)`"], 0, "What happens to the old total on each turn?"),
          code("This should print the average, 4.0. It prints 5.0. What's the fix?", "a = 2\nb = 6\nprint(a + b / 2)", ["`print(a + b // 2)`", "`print(a / 2 + b)`", "`print(a * b / 2)`", "`print((a + b) / 2)`"], 3, "Which goes first here, the plus or the division?"),
          code("18-year-olds should be allowed in, but they aren't. What's the fix?", "if age > 18:\n    print(\"Come in\")\nelse:\n    print(\"Sorry\")", ["`if age < 18:`", "`if age >= 18:`", "`if age == 18:`", "`if age > 19:`"], 1, "Try it with exactly 18. Values right at the limit are where many bugs hide."),
          code("This should print “done” once, at the end. It prints it three times. What's the fix?", "for i in range(3):\n    print(i)\n    print(\"done\")", ["Use `range(1)`", "Delete `print(i)`", "Move `print(\"done\")` to the left, out of the loop", "Add a `break` at the end"], 2, "Which lines does the loop repeat?"),
          mc("Your program gives a wrong number and you don't know why. What is the best first step?", ["Print the values in the middle to see where they go wrong", "Delete everything and start again", "Change random lines until it works", "Run it again and hope"], 0, "You need to see what the program is really doing."),
          sort("Good ways to debug, or a waste of time?", { "Helps": ["Try a smaller example", "Explain the code out loud", "Change one thing at a time"], "Doesn't help": ["Change five things at once", "Ignore the error message"] }, "If you change many things and it works, do you know which one fixed it?"),
        ],
      },
    ],
  },
  {
    name: "How the web works",
    description: "What happens when you open a page, and the three languages it's built with.",
    stage: "On the web",
    note: "You can do this step any time if you're curious. Open your browser's developer tools (F12) and look at a page you like.",
    quizzes: [
      {
        title: "What happens when you open a page",
        level: "Beginner",
        description: "Browsers, servers, addresses and status codes.",
        instructions: "No code this time. Think about what has to happen between pressing Enter and seeing the page.",
        skills: ["Web basics"],
        questions: [
          mc("What does a browser do?", ["It stores every website in the world", "It asks for pages and shows them to you", "It writes the code of a website", "It gives you an internet connection"], 1, "Firefox, Chrome and Safari are browsers."),
          mc("What is a server?", ["A very fast browser", "The cable that connects you to the internet", "A computer that waits for requests and sends answers", "A program that removes viruses"], 2, "Somebody has to answer when your browser asks for a page."),
          mc("What does a page that gives a 404 tell you?", ["Your internet is off", "You have to log in", "The server is broken", "The server answered, but that page isn't there"], 3, "You did get an answer. It just wasn't the page."),
          mc("Why does the `s` in `https` matter?", ["What you send and receive is encrypted on the way", "The page loads in a second", "The website is honest", "The page is saved on your computer"], 0, "It protects the connection. It says nothing about who is on the other side."),
          match("Match each part of https://example.com/shop?color=red", [
            ["https", "How to talk to the server"],
            ["example.com", "Which site to ask"],
            ["/shop", "Which page you want"],
            ["?color=red", "Extra details for that page"],
          ], "Read the address from left to right, from general to specific."),
          sort("Does it happen in the browser or on the server?", { "Browser": ["Showing a button on your screen", "Reacting when you click a menu"], "Server": ["Checking a password at login", "Keeping everyone's orders"] }, "Anything secret or shared by everyone can't depend on your own computer."),
        ],
      },
      {
        title: "HTML, CSS and JavaScript",
        level: "Beginner",
        description: "The three languages of every web page and what each one is for.",
        instructions: "Think of a house: HTML is the walls, CSS is the paint, and JavaScript is the electricity.",
        skills: ["Web basics", "Programming basics"],
        questions: [
          match("Match each one to its job.", [
            ["HTML", "What is on the page"],
            ["CSS", "How it looks"],
            ["JavaScript", "What it does when you use it"],
          ], "Walls, paint and electricity."),
          mc("Which line makes the main title of a page?", ["`<p>My site</p>`", "`<title-big>My site</title-big>`", "`<h1>My site</h1>`", "`<a>My site</a>`"], 2, "`h` stands for heading, and 1 is the most important."),
          code("What does this make?", "<a href=\"https://example.com\">Visit</a>", ["A link with the text “Visit”", "A picture called “Visit”", "A button that closes the page", "A title"], 0, "`href` is the address it goes to."),
          code("What does this CSS do?", "p {\n  color: blue;\n}", ["Adds the word “blue” to the page", "Makes the background blue", "Creates a paragraph", "Makes the text of every paragraph blue"], 3, "The part before `{` says what is styled. `p` is a paragraph."),
          code("What does this JavaScript do?", "button.addEventListener(\"click\", () => {\n  alert(\"Hi!\");\n});", ["Shows “Hi!” as soon as the page opens", "Shows “Hi!” when the button is clicked", "Clicks the button by itself", "Changes the button's text to “Hi!”"], 1, "It waits for something to happen first."),
          sort("Which language would you use?", { "HTML": ["Add a picture", "Add a list"], "CSS": ["Make the title bigger", "Put two boxes side by side"], "JavaScript": ["Count clicks on a button", "Show a message after 5 seconds"] }, "Is it about what's there, how it looks, or what it does?"),
        ],
      },
    ],
  },
];

async function main() {
  const prisma = new PrismaClient();
  try {
    const username = process.env.EXPERT_USERNAME ?? "shrimpo";
    await prisma.$transaction(
      async (tx) => {
        const subject = await tx.subject.findUnique({ where: { name: "Programming" }, include: { skills: true } });
        if (!subject) throw new Error("No Programming subject: run prisma/content/math-programming.ts first");
        const user = await tx.user.findUnique({ where: { username }, select: { id: true } });
        const expert = user && (await tx.subjectExpert.findUnique({ where: { subjectId_userId: { subjectId: subject.id, userId: user.id } } }));
        if (!expert) throw new Error(`@${username} is not an expert in Programming`);
        const skillIds = new Map(subject.skills.map((k) => [k.name, k.id]));

        const hadRoadmap = (await tx.roadmapStep.count({ where: { subjectId: subject.id, userId: expert.userId } })) > 0;
        let order = 1; // the warm-up is 0
        let made = 0;
        for (const [i, s] of SECTIONS.entries()) {
          const section =
            (await tx.section.findUnique({ where: { subjectId_name: { subjectId: subject.id, name: s.name } } })) ??
            (await tx.section.create({ data: { subjectId: subject.id, name: s.name, description: s.description, order: i } }));

          // A roadmap the expert already started is theirs: leave it alone.
          if (!hadRoadmap) {
            await tx.roadmapStep.create({
              data: { subjectId: subject.id, userId: expert.userId, sectionId: section.id, order: i, stage: s.stage, note: s.note },
            });
          }

          if (i === 0) {
            const warmUp = await tx.qMTopic.findFirst({ where: { subjectId: subject.id, title: WARM_UP }, include: { questions: true } });
            if (warmUp && !warmUp.sectionId) await tx.qMTopic.update({ where: { id: warmUp.id }, data: { sectionId: section.id } });
            for (const q of warmUp?.questions ?? []) {
              const fenced = WARM_UP_CODE.find((c) => c.replace("```\n", "").replace("\n```", "") === q.prompt);
              if (fenced) await tx.qMQuestion.update({ where: { id: q.id }, data: { prompt: fenced } });
            }
          }

          for (const quiz of s.quizzes) {
            const at = order++;
            if (await tx.qMTopic.findFirst({ where: { subjectId: subject.id, title: quiz.title }, select: { id: true } })) continue;
            const skills = quiz.skills.map((name) => {
              const id = skillIds.get(name);
              if (!id) throw new Error(`Programming has no skill “${name}” (renamed?)`);
              return id;
            });
            const topic = await tx.qMTopic.create({
              data: {
                subjectId: subject.id,
                sectionId: section.id,
                createdById: expert.userId,
                title: quiz.title,
                description: quiz.description,
                instructions: quiz.instructions,
                level: quiz.level,
                order: at,
                questions: { create: quiz.questions.map((q, n) => ({ order: n, type: q.type, prompt: q.prompt, hint: q.hint ?? null, data: q.data })) },
              },
            });
            await tx.qMTopicSkill.createMany({ data: skills.map((skillId) => ({ topicId: topic.id, skillId, subjectId: subject.id })) });
            made++;
          }
        }
        console.log(`Programming: ${made} quizzes created, ${hadRoadmap ? "roadmap already there, left alone" : `roadmap with ${SECTIONS.length} steps created`}`);
      },
      { timeout: 60_000 },
    );
  } finally {
    await prisma.$disconnect();
  }
}

/** The warm-up's code questions as math-programming.ts writes them now; older databases have them without the fences. */
const WARM_UP_CODE = [
  "After these two lines, what is x?\n\n```\nx = 5\nx = x + 2\n```",
  "What does this print when age is 13?\n\n```\nif age >= 13:\n    print(\"ok\")\n```",
  "What does this print?\n\n```\nfor i in range(3):\n    print(i)\n```",
  "This should print 1 to 5, but it prints 1 to 4. What's the fix?\n\n```\nfor i in range(1, 5):\n    print(i)\n```",
];

if (process.argv[1]?.endsWith("programming-course.ts")) void main();
