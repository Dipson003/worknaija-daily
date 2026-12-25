/* Regression tests for the Interview Confidence Coach grammar engine.
   Run: node scripts/test-interview-grammar.js
   Error cases must be flagged with the expected correction.
   Clean cases must produce zero issues (false-positive guard). */
'use strict';
var m = require('../assets/interview.js');
var failures = [], passed = 0;

function expectFix(sentence, fixIncludes) {
  var issues = m.grammarIssues(sentence);
  var corrected = m.correctedText(sentence, issues);
  var ok = issues.length > 0 && corrected.toLowerCase().indexOf(fixIncludes.toLowerCase()) !== -1;
  if (ok) { passed++; }
  else failures.push('MISS: "' + sentence + '" expected correction containing "' + fixIncludes + '", got issues=' +
    JSON.stringify(issues.map(function (i) { return i.snippet + '->' + i.fix; })) + ' corrected="' + corrected + '"');
}
function expectClean(sentence) {
  var issues = m.grammarIssues(sentence);
  if (issues.length === 0) { passed++; }
  else failures.push('FALSE POSITIVE: "' + sentence + '" flagged ' +
    JSON.stringify(issues.map(function (i) { return i.snippet + '->' + i.fix; })));
}

/* Agreement */
expectFix('I is a graduate of the University of Ibadan.', 'I am');
expectFix('I has worked in a bank for three years.', 'I have');
expectFix('She work in customer service.', 'She works');
expectFix('He handle complaints every day.', 'He handles');
expectFix('It depend on the customer.', 'It depends');
expectFix('They was happy with the result.', 'They were');
expectFix('We was in the office yesterday.', 'We were');
expectFix('You is welcome to ask questions.', 'You are');
expectFix('My manager work with the team.', 'manager works');
expectFix('The customer don\'t has her card.', "customer doesn't have");
expectFix('He don\'t know the answer.', "He doesn't know");
expectFix('Students works hard in my class.', 'Students work');
expectFix('People is waiting outside.', 'People are');
expectFix('Everyone are ready for the interview.', 'Everyone is');
expectFix('There is many people in the hall.', 'There are many');
expectFix('There are a problem with the record.', 'There is a');
expectFix('I works well under pressure.', 'I work');
expectFix('She be my supervisor.', 'She is');

/* Verb form after helpers */
expectFix('I did not went back to the office.', 'did not go');
expectFix('She didn\'t came to work.', "didn't come");
expectFix('He doesn\'t has experience.', "doesn't have");
expectFix('I can to handle this task.', 'I can handle');
expectFix('I will to bring good results.', 'I will bring');
expectFix('She wants to went home early.', 'to go');
expectFix('I have went to Lagos twice.', 'I have gone');
expectFix('She has did the work already.', 'She has done');
expectFix('We have saw the report.', 'We have seen');
expectFix('I have handle many customers.', 'I have handled');
expectFix('I am go to the office now.', 'I am going');
expectFix('She is work in a bank.', 'She is working');
expectFix('He was went to school yesterday.', 'He went');
expectFix('After finish the report, I called her.', 'After finishing');
expectFix('Before go home, check the records.', 'Before going');
expectFix('I want you go with me.', 'want you to go');
expectFix('My manager made me to stay late.', 'made me stay');
expectFix('I should of called the customer.', 'should have');
expectFix('I am suppose to start on Monday.', 'supposed to');
expectFix('I can be able to work shifts.', 'I can work');

/* Tense and time markers */
expectFix('Yesterday I go to the office.', 'Yesterday I went');
expectFix('Last year I work in a school.', 'Last year I worked');
expectFix('I see him yesterday.', 'I saw him yesterday');
expectFix('Tomorrow I went to Lagos.', 'Tomorrow I will go');
expectFix('I have done it yesterday.', 'I did it yesterday');
expectFix('I have worked here since three years.', 'for three years');
expectFix('I am working here since 2022.', 'have been working here since');
expectFix('I work here since 2022.', 'I have worked here since 2022');
expectFix('If I will get this job, I will work hard.', 'If I get this job');
expectFix('When he will come, tell me.', 'When he comes');
expectFix('Since I graduate, I have been teaching.', 'Since I graduated');
expectFix('I am having experience in banking.', 'I have experience');
expectFix('I wish I can speak German.', 'wish I could');

/* Articles, comparatives, possessives */
expectFix('I waited for a hour.', 'an hour');
expectFix('She is a honest person.', 'an honest');
expectFix('He is an university graduate.', 'a university');
expectFix('I need an job urgently.', 'a job');
expectFix('This is more better than before.', 'better');
expectFix('It was the most easiest task.', 'easiest');
expectFix('My English is more good now.', 'better');
expectFix('She is very much happy today.', 'very happy');
expectFix('He is stronger then me.', 'stronger than');
expectFix('Your going to succeed.', "You're going");
expectFix('You\'re experience is impressive.', 'Your experience');
expectFix('Their is a vacancy in Lagos.', 'There is');
expectFix('Its a good opportunity.', "It's a");
expectFix('Am a graduate of History.', 'I am a graduate');
expectFix('I am teacher in a private school.', 'I am a teacher');
expectFix('She works as manager in a hotel.', 'as a manager');

/* Countable nouns and quantity */
expectFix('I need many information about the role.', 'much information');
expectFix('We received informations from customers.', 'information');
expectFix('She gave me advices yesterday.', 'advice');
expectFix('Much people applied for the job.', 'Many people');
expectFix('One of the student was absent.', 'One of the students');
expectFix('Each students must submit the form.', 'Each student');
expectFix('I have two year experience in sales.', 'two years of experience');
expectFix('The childrens are in class.', 'children');

/* Pronouns and subjects */
expectFix('Me and my team solved the problem.', 'My team and I');
expectFix('Between you and I, the salary is small.', 'between you and me');
expectFix('My manager and myself went there.', 'My manager and I');
expectFix('Please contact myself tomorrow.', 'contact me');
expectFix('My manager he told me the news.', 'manager told');
expectFix('Me I can work any shift.', 'I can work');

/* Prepositions and collocations */
expectFix('We discussed about the problem.', 'discussed the problem');
expectFix('He returned back yesterday.', 'returned yesterday');
expectFix('I can cope up with pressure.', 'cope with');
expectFix('The team comprise of five people.', 'comprise five');
expectFix('It depends of the situation.', 'depends on');
expectFix('She is married with a teacher.', 'married to');
expectFix('I am interested on this role.', 'interested in');
expectFix('He is responsible of the records.', 'responsible for');
expectFix('We arrived to Lagos at night.', 'arrived at Lagos');
expectFix('She entered into the office quietly.', 'entered the office');
expectFix('I requested for leave last month.', 'requested leave');
expectFix('Please emphasise on quality.', 'emphasise quality');
expectFix('I want to apply to the job.', 'apply for the job');
expectFix('I graduated University of Ibadan in 2025.', 'graduated from university');
expectFix('Please borrow me your pen.', 'lend me');
expectFix('Off the light when you leave.', 'Switch off the light');
expectFix('I did a mistake in the report.', 'made a mistake');
expectFix('We made research on customers.', 'did research');
expectFix('Listen me carefully.', 'Listen to me');
expectFix('I live at Lagos now.', 'in Lagos');
expectFix('The meeting is in Monday.', 'on Monday');
expectFix('I started on January.', 'in January');
expectFix('I saw it in the internet.', 'on the internet');
expectFix('He does not have no money.', 'have any money');
expectFix('Although he was late, but he finished.', 'Although he was late, he finished');
expectFix('I dont know the answer.', "don't know");
expectFix('i am ready to start.', 'I am ready');

/* The full error sample used by the Try an error example button */
(function () {
  var bad = 'Am a graduate and I has worked in a bank since three years. Yesterday I go to office and my manager he tell me that a customer don\'t has her card. I did not went back, I resolves it and she was very much happy. If I will get this job, I will to bring more better results.';
  var a = m.analyseAnswer(bad, { expectedTense: 'past', keywords: ['customer'] });
  if (a.issueCount >= 10) passed++; else failures.push('SAMPLE: expected at least 10 issues, got ' + a.issueCount);
  if (a.corrected.indexOf('very very') === -1) passed++; else failures.push('SAMPLE: corrected text has "very very": ' + a.corrected);
  if (a.scores.grammar < 40) passed++; else failures.push('SAMPLE: grammar score should be low, got ' + a.scores.grammar);
})();

expectFix('She possess good communication skills.', 'She possesses');
expectFix('I am capable to handle difficult customers.', 'capable of handling');
expectFix('I have ability to work with a team.', 'have the ability');
expectFix('I am good in English and Yoruba.', 'good at English');
expectFix('I did not knew the answer.', 'did not know');

/* Clean answers must not be flagged */
expectClean('I am a customer service professional and I have worked with customers in a bank.');
expectClean('Last year, a customer came in angry because a transfer had failed twice.');
expectClean('I listened first, I checked the record, and I called the operations team while the customer waited.');
expectClean('We found the error and we reversed the charge the same day.');
expectClean('The customer thanked me and later opened another account with us.');
expectClean('I learned that calm listening and clear updates build trust, and I will bring that same care to this role.');
expectClean('She works in a bank and he handles complaints every day.');
expectClean('They were happy because the team had finished the report.');
expectClean('I have gone to Lagos twice this year.');
expectClean('She has done the work already and sent the report.');
expectClean('I am going to the office now.');
expectClean('After finishing the report, I called her.');
expectClean('I want you to go with me to the meeting.');
expectClean('My manager made me stay late to finish the records.');
expectClean('Yesterday I went to the office and resolved the complaint.');
expectClean('I have worked here for three years.');
expectClean('I have been working here since 2022.');
expectClean('If I get this job, I will work hard and learn quickly.');
expectClean('When he comes, please tell me.');
expectClean('I waited for an hour at the university gate.');
expectClean('He is a university graduate and an honest person.');
expectClean('This result is better than the last one.');
expectClean('Your working experience is impressive.');
expectClean('There is a vacancy in Lagos and there are many applicants.');
expectClean('I am a teacher and she works as a manager in a hotel.');
expectClean('I need more information about the role.');
expectClean('Many people applied for the job.');
expectClean('One of the students was absent yesterday.');
expectClean('Each student must submit the form on Monday.');
expectClean('My team and I solved the problem together.');
expectClean('Between you and me, the salary is fair.');
expectClean('Please contact me tomorrow morning.');
expectClean('We discussed the problem and returned the next day.');
expectClean('I can cope with pressure and I depend on clear records.');
expectClean('She is married to a teacher and lives in Lagos.');
expectClean('I am interested in this role because I am responsible for customer records.');
expectClean('We arrived in Lagos at night and entered the office early.');
expectClean('I applied for the job and graduated from the University of Ibadan in 2025.');
expectClean('Please lend me your pen for a minute.');
expectClean('I made a mistake in the report and corrected it the same day.');
expectClean('Access to records and reports is restricted to managers.');
expectClean('This is work I enjoy, and it is help I am proud to offer.');
expectClean('I have experience in banking and I have knowledge of customer records.');
expectClean('The news is good and people are waiting outside.');
expectClean('Although he was late, he finished the work.');
expectClean('I handle customers well, and yesterday I resolved a difficult complaint.');
expectClean('Team work and clear communication helped us deliver on time.');
expectClean('I will start next week and I plan to learn the system quickly.');
expectClean('She does not have any money for transport today.');
expectClean('I have been working as a customer service representative for two years.');
expectClean('I would like to work in your organisation because I respect your values.');
expectClean('I am currently awaiting NYSC deployment and I can start immediately.');

if (failures.length) {
  console.error('Interview grammar tests FAILED (' + failures.length + '):');
  failures.forEach(function (f) { console.error(' - ' + f); });
  process.exit(1);
}
console.log('Interview grammar tests passed: ' + passed + ' cases');
