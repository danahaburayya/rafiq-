import assert from 'node:assert/strict';
import { generateStudyPlan, toMinutes, validISODate } from '../src/logic/studyPlanner.js';

assert.equal(toMinutes('09:30'),570);
assert.equal(toMinutes('25:00'),null);
assert.equal(validISODate('2026-11-23'),true);
assert.equal(validISODate('23-11-2026'),false);
assert.equal(validISODate('2026-02-31'),false);

const plan=generateStudyPlan({
 startDate:'2026-11-23', currentDateTime:'2026-11-20T08:00:00',
 tasks:[{id:'a',title:'Prepare for exam',course:'Networks',dueDate:'2026-11-23',priority:'High',estimatedMinutes:90,done:false}],
 courses:[{id:'c',name:'Lecture',day:'Mon',startTime:'09:00',endTime:'10:00'}],
 availability:[{id:'w',day:'Mon',start:'09:00',end:'12:00'}],
 blockMinutes:45,breakMinutes:15,maxDailyMinutes:180
});
assert.equal(plan.sessions.length,2);
assert.equal(plan.sessions[0].startTime,'10:00');
assert.equal(plan.sessions[0].endTime,'10:45');
assert.equal(plan.sessions[1].startTime,'11:00');
assert.equal(plan.unplaced.length,0);
const afterApproval=generateStudyPlan({startDate:'2026-11-23',currentDateTime:'2026-11-20T08:00:00',tasks:[{id:'a',title:'Prepare for exam',course:'Networks',dueDate:'2026-11-23',priority:'High',estimatedMinutes:90,done:false}],courses:[{id:'c',name:'Lecture',day:'Mon',startTime:'09:00',endTime:'10:00'}],availability:[{id:'w',day:'Mon',start:'09:00',end:'12:00'}],existingSessions:plan.sessions,blockMinutes:45,breakMinutes:15,maxDailyMinutes:180});
assert.equal(afterApproval.sessions.length,0, 'approved sessions must not be suggested again');

const capped=generateStudyPlan({startDate:'2026-11-23',currentDateTime:'2026-11-20T08:00:00',tasks:[{id:'b',title:'Long task',dueDate:'2026-11-23',estimatedMinutes:240}],availability:[{day:'Mon',start:'09:00',end:'16:00'}],maxDailyMinutes:90});
assert.equal(capped.sessions.reduce((n,x)=>n+x.durationMinutes,0),90);
assert.equal(capped.unplaced[0].remainingMinutes,150);
const weeklyCapped=generateStudyPlan({startDate:'2026-11-23',currentDateTime:'2026-11-20T08:00:00',tasks:[{id:'weekly',title:'Big project',estimatedMinutes:600}],availability:[{day:'Mon',start:'09:00',end:'17:00'},{day:'Tue',start:'09:00',end:'17:00'},{day:'Wed',start:'09:00',end:'17:00'}],weeklyGoalMinutes:120,maxDailyMinutes:180});
assert.equal(weeklyCapped.sessions.reduce((n,x)=>n+x.durationMinutes,0),240);
assert.equal(weeklyCapped.unplaced[0].remainingMinutes,360);


const lateToday=generateStudyPlan({startDate:'2026-11-23',currentDateTime:'2026-11-23T12:30:00',tasks:[{id:'today',title:'Today task',dueDate:'2026-11-23',estimatedMinutes:45}],availability:[{day:'Mon',start:'09:00',end:'14:00'}]});
assert.equal(lateToday.sessions[0].startTime,'12:45','today must not receive past sessions');
const overdue=generateStudyPlan({startDate:'2026-11-23',currentDateTime:'2026-11-23T08:00:00',tasks:[{id:'late',title:'Overdue',dueDate:'2026-11-22',estimatedMinutes:60}],availability:[{day:'Mon',start:'09:00',end:'12:00'}]});
assert.equal(overdue.sessions.length,0);
assert.match(overdue.unplaced[0].reason,/deadline has passed/);

console.log('Study planner tests passed.');
