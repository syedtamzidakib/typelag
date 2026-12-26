// The words and quotes used in the tests. Add your own here.

const WORDS = `
the of and to in is you that it he was for on are as with his they at be this
have from or one had by word but not what all were we when your can said there
use an each which she do how their if will up other about out many then them
these so some her would make like him into time has look two more write go see
number no way could people my than first water been call who oil its now find
long down day did get come made may part over new sound take only little work
know place year live me back give most very after thing our just name good
sentence man think say great where help through much before line right too mean
old any same tell boy follow came want show also around form three small set put
end does another well large must big even such because turn here why ask went
men read need land different home us move try kind hand picture again change off
play spell air away animal house point page letter mother answer found study
still learn should world high every near food between own below country
plant last school father keep tree never start city earth eye light thought head
under story saw left few while along might close something seem next hard open
example begin life always those both paper together got group often run important
until children side feet car mile night walk white sea began grow took river
four carry state once book hear stop without second later miss idea enough eat
face watch far really almost let above girl sometimes mountain cut young talk
soon list song being leave family body music colour stand sun question fish area
mark dog horse birds problem complete room knew since ever piece told usually
friends easy heard order red door sure become top ship across today during short
better best however low hours black products happened whole measure remember
early waves reached listen wind rock space covered fast several hold himself
toward five step morning passed vowel true hundred against pattern table north
slowly money map farm pulled draw voice seen cold cried plan notice south sing
war ground fall king town unit figure certain field travel wood fire upon
quick quiet quite quarter queen equal require quality join job judge joke enjoy
subject object major project zero size zone lazy prize amazing realize dozen
puzzle box six fix mix exact expect extra relax taxi explain key kitchen
value visit view vote village drive bridge brown bring basket cover club
`.trim().split(/\s+/);

// Every quote is old enough to be free for anyone to use.
const QUOTES = [
  { text: "It was the best of times, it was the worst of times.", from: "Charles Dickens, A Tale of Two Cities" },
  { text: "There is nothing either good or bad, but thinking makes it so.", from: "William Shakespeare, Hamlet" },
  { text: "To be, or not to be: that is the question.", from: "William Shakespeare, Hamlet" },
  { text: "The course of true love never did run smooth.", from: "William Shakespeare, A Midsummer Night's Dream" },
  { text: "It is a truth universally acknowledged, that a single man in possession of a good fortune, must be in want of a wife.", from: "Jane Austen, Pride and Prejudice" },
  { text: "Beware; for I am fearless, and therefore powerful.", from: "Mary Shelley, Frankenstein" },
  { text: "You see, but you do not observe. The distinction is clear.", from: "Arthur Conan Doyle, A Scandal in Bohemia" },
  { text: "We're all mad here. I'm mad. You're mad.", from: "Lewis Carroll, Alice's Adventures in Wonderland" },
  { text: "I am no bird; and no net ensnares me: I am a free human being with an independent will.", from: "Charlotte Bronte, Jane Eyre (part of a longer line)" },
  { text: "It is not down in any map; true places never are.", from: "Herman Melville, Moby-Dick" },
  { text: "Happy families are all alike; every unhappy family is unhappy in its own way.", from: "Leo Tolstoy, Anna Karenina" },
  { text: "A house divided against itself cannot stand.", from: "Abraham Lincoln, speech in 1858" },
  { text: "If I have seen further, it is by standing on the shoulders of giants.", from: "Isaac Newton, letter in 1675 (modern spelling)" },
  { text: "Our life is frittered away by detail.", from: "Henry David Thoreau, Walden" }
];
