const test=require('node:test');const assert=require('node:assert/strict');const {eligible,recommend}=require('./planner');
test('no prerequisites',()=>assert.equal(eligible({prerequisites:[]},[]),true));
test('missing prerequisites',()=>assert.equal(eligible({prerequisites:[['A']]},[]),false));
test('alternative prerequisites',()=>assert.equal(eligible({prerequisites:[['A','B']]},['B']),true));
test('completed courses are excluded',()=>assert.equal(recommend([{code:'A',prerequisites:[]}],['A']).length,0));
