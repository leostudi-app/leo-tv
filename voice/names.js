/* First names My Play Star can say out loud (recorded once each as "Ava", "Ava!" and "Ava,").
   Popular names for children born in the UK in recent years. A child whose name isn't here hears "superstar" until it's added:
   add the name, push, and the voice workflow records it. Keep one name per entry, spelt as families write it. */
module.exports = [
  // Girls
  'Olivia', 'Amelia', 'Isla', 'Ava', 'Ivy', 'Freya', 'Lily', 'Florence', 'Mia', 'Willow', 'Rosie', 'Sophia', 'Isabella', 'Grace', 'Daisy',
  'Sienna', 'Poppy', 'Elsie', 'Emily', 'Ella', 'Evelyn', 'Phoebe', 'Sofia', 'Evie', 'Charlotte', 'Harper', 'Millie', 'Matilda', 'Maya', 'Sophie',
  'Alice', 'Emilia', 'Isabelle', 'Ruby', 'Luna', 'Maisie', 'Aria', 'Penelope', 'Mila', 'Bonnie', 'Eva', 'Hallie', 'Eliza', 'Ada', 'Violet',
  'Esme', 'Arabella', 'Imogen', 'Jessica', 'Delilah', 'Thea', 'Margot', 'Ophelia', 'Lyla', 'Iris', 'Aurora', 'Lottie', 'Hannah', 'Chloe', 'Scarlett',
  'Elodie', 'Lucy', 'Robyn', 'Orla', 'Eleanor', 'Erin', 'Edith', 'Harriet', 'Nancy', 'Mabel', 'Clara', 'Martha', 'Georgia', 'Beatrice', 'Ayla',
  'Holly', 'Gracie', 'Hazel', 'Ellie', 'Layla', 'Zara', 'Nova', 'Molly', 'Anna', 'Elizabeth', 'Heidi', 'Rose', 'Annabelle', 'Lola', 'Jasmine',
  'Amber', 'Megan', 'Abigail', 'Emma', 'Lilly', 'Lilly-Mae', 'Maria', 'Fatima', 'Aisha', 'Maryam', 'Zainab', 'Hafsa', 'Inaaya', 'Amira', 'Khadija',
  'Hana', 'Eden', 'Summer', 'Sky', 'Skye', 'Maddison', 'Madison', 'Olive', 'Peggy', 'Pearl', 'Primrose', 'Rosa', 'Ruth', 'Sadie', 'Sara',
  'Sarah', 'Seraphina', 'Stella', 'Tilly', 'Victoria', 'Winnie', 'Zoe', 'Zoë', 'Aoife', 'Niamh', 'Ciara', 'Caitlin', 'Ffion', 'Seren', 'Cerys',
  'Mali', 'Eira', 'Elin', 'Catrin', 'Megan', 'Kayla', 'Leah', 'Lexi', 'Libby', 'Lydia', 'Mae', 'Maeve', 'Myla', 'Nell', 'Nellie',
  'Orla-Rose', 'Paige', 'Quinn', 'Rachel', 'Rebecca', 'Remi', 'Riley', 'Rowan', 'Sapphire', 'Serena', 'Tia', 'Valentina', 'Wren', 'Yasmin', 'Zuzanna',
  'Alba', 'Alexandra', 'Alexa', 'Amaya', 'Amelie', 'April', 'Ariana', 'Aurelia', 'Autumn', 'Bella', 'Belle', 'Bethany', 'Blossom', 'Bridget', 'Callie',
  'Cara', 'Carys', 'Cora', 'Darcey', 'Darcie', 'Darcy', 'Dolly', 'Dorothy', 'Eloise', 'Elsa', 'Emmie', 'Esther', 'Etta', 'Eve', 'Faith',
  'Felicity', 'Fern', 'Frankie', 'Gabriella', 'Gemma', 'Genevieve', 'Hattie', 'Hope', 'India', 'Indie', 'Isabel', 'Jade', 'Jemima', 'Josephine', 'Julia',
  'Juniper', 'Kitty', 'Lara', 'Laura', 'Lacey', 'Lena', 'Lilah', 'Lilian', 'Lillian', 'Lily-Rose', 'Lucia', 'Lyra', 'Madeleine', 'Marnie', 'Mary',
  'Matilde', 'Maya-Rose', 'Mollie', 'Naomi', 'Natalia', 'Nina', 'Nora', 'Norah', 'Odette', 'Orlaith', 'Pippa', 'Piper', 'Raya', 'Rhea', 'Rosalie',
  'Sasha', 'Savannah', 'Selena', 'Sienna-Rose', 'Sylvie', 'Talia', 'Tallulah', 'Teddie', 'Trinity', 'Vienna', 'Vivienne', 'Yara', 'Zahra', 'Zoya',
  // Boys
  'Muhammad', 'Noah', 'Oliver', 'George', 'Arthur', 'Leo', 'Harry', 'Oscar', 'Archie', 'Henry', 'Theodore', 'Freddie', 'Jack', 'Charlie', 'Theo',
  'Alfie', 'Jacob', 'Thomas', 'Finley', 'Arlo', 'William', 'Lucas', 'Roman', 'Tommy', 'Isaac', 'Teddy', 'Alexander', 'Luca', 'Edward', 'James',
  'Joshua', 'Albie', 'Elijah', 'Max', 'Mohammed', 'Reggie', 'Hudson', 'Ronnie', 'Rory', 'Louie', 'Jude', 'Ezra', 'Sebastian', 'Ethan', 'Jaxon',
  'Hugo', 'Albert', 'Elliot', 'Mason', 'Harrison', 'Toby', 'Zachary', 'Sonny', 'Frederick', 'Dylan', 'Benjamin', 'Ralph', 'Otis', 'Jesse', 'Louis',
  'Samuel', 'Rowan', 'Daniel', 'Felix', 'Ollie', 'Liam', 'Ibrahim', 'Bobby', 'Harvey', 'Tobias', 'Leon', 'Jasper', 'Joseph', 'Logan', 'Stanley',
  'Gabriel', 'Ryan', 'Ezekiel', 'Michael', 'Austin', 'Riley', 'Adam', 'Caleb', 'Alex', 'Nathan', 'Harley', 'Elliott', 'Chester', 'Musa', 'Yusuf',
  'Ali', 'Omar', 'Ayaan', 'Zayn', 'Aarav', 'Rayan', 'Hamza', 'Idris', 'Aryan', 'Kai', 'Kian', 'Brody', 'Carter', 'Cody', 'Cooper',
  'Dexter', 'Eddie', 'Elias', 'Ellis', 'Emmett', 'Ernie', 'Finn', 'Frankie', 'Fraser', 'Gethin', 'Gruffydd', 'Harris', 'Hunter',
  'Jake', 'Jamie', 'Jenson', 'Joey', 'Jonah', 'Jonathan', 'Kayden', 'Leighton', 'Lennon', 'Lenny', 'Levi', 'Lewis', 'Lochlan', 'Lorcan', 'Luke',
  'Malachi', 'Mark', 'Marley', 'Matthew', 'Maximilian', 'Miles', 'Milo', 'Nathaniel', 'Nico', 'Oakley', 'Orson', 'Owen', 'Patrick', 'Percy',
  'Peter', 'Ralphie', 'Reuben', 'Rhys', 'Robert', 'Robin', 'Ronan', 'Ruben', 'Rupert', 'Sam', 'Sami', 'Seth', 'Sidney', 'Silas', 'Solomon',
  'Spencer', 'Sully', 'Syd', 'Taylor', 'Teo', 'Tyler', 'Vincent', 'Wilbur', 'Wilfred', 'Will', 'Xavier', 'Zac', 'Zack', 'Abdullah', 'Aaron',
  'Ahmed', 'Aiden', 'Ben', 'Billy', 'Blake', 'Bodhi', 'Callum', 'Cameron', 'Cillian', 'Conor', 'Connor', 'Cormac', 'Dáithí', 'Darragh', 'Declan',
  'Dominic', 'Eli', 'Eric', 'Euan', 'Evan', 'Ewan', 'Fletcher', 'Francis', 'Gabe', 'Grayson', 'Gus', 'Hector', 'Ivan', 'Jackson',
  'Jayden', 'Jensen', 'Joel', 'John', 'Jonas', 'Kit', 'Kobe', 'Laurie', 'Lucian', 'Magnus', 'Mateo', 'Mikey', 'Monty', 'Morgan', 'Ned',
  'Noel', 'Oisín', 'Ozzy', 'Parker', 'Rafael', 'Rocco', 'Rudy', 'Ryder', 'Sean', 'Shay', 'Tadhg', 'Tom', 'Wesley',
  'Wyatt', 'Zane', 'Ari', 'Ashton', 'Asher', 'Axel', 'Beau', 'Bertie', 'Brodie', 'Cassius', 'Danny', 'Dougie', 'Edwin', 'Enzo',
  // Either
  'Alex', 'Charlie', 'Frankie', 'Jamie', 'Jordan', 'Morgan', 'Quinn', 'Remy', 'River', 'Robin', 'Rowan', 'Sam', 'Sasha', 'Taylor', 'Billie',
  'Sunny', 'Ellis', 'Max', 'Nico', 'Andy', 'Kris', 'Toni', 'Sage', 'Indigo', 'Arden', 'Ari', 'Jo', 'Lou', 'Ray', 'Kai'
];
