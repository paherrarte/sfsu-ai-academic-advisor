
const test = require('node:test');
const assert = require('node:assert/strict');
const courses = require('../data/courses.json');
const { eligible, recommend } = require('./planner');

// External prerequisites documented in COURSE_SOURCES.md
const externalPrerequisites = new Set(['CSC 210']);

const validCategories = new Set([
    'core',
    'advanced',
    'math_physics',
    'elective',
    'support'
]);

// Find a course by its course code
function getCourse(code) {
    const course = courses.find(item => item.code === code);
    assert.ok(course, `Course not found: ${code}`);
    return course;
}

// Course database validation

test('course database is not empty', () => {
    assert.ok(courses.length > 0);
});

test('course codes are unique', () => {
    const codes = courses.map(course => course.code);
    assert.equal(new Set(codes).size, codes.length);
});

test('course codes and titles are valid', () => {
    for (const course of courses) {
        assert.ok(typeof course.code === 'string');
        assert.ok(course.code.trim().length > 0);
        assert.ok(typeof course.title === 'string');
        assert.ok(course.title.trim().length > 0);
    }
});

test('course units are valid', () => {
    for (const course of courses) {
        assert.ok(
            Number.isInteger(course.units) &&
            course.units > 0,
            `Invalid units: ${course.code}`
        );
    }
});

test('course categories are valid', () => {
    for (const course of courses) {
        assert.ok(
            validCategories.has(course.category),
            `Invalid category: ${course.code}`
        );
    }
});

test('all courses use the correct catalog year', () => {
    for (const course of courses) {
        assert.equal(course.catalogYear, '2026-2027');
    }
});

test('all courses include an official SFSU source', () => {
    for (const course of courses) {
        assert.equal(
            new URL(course.source).hostname,
            'bulletin.sfsu.edu'
        );
    }
});

test('no placeholder courses remain', () => {
    for (const course of courses) {
        assert.ok(!course.code.includes('DEMO'));
        assert.ok(!course.title.includes('DEMO'));
        assert.notEqual(course.source, 'placeholder');
    }
});

test('prerequisites use valid OR groups', () => {
    for (const course of courses) {
        assert.ok(Array.isArray(course.prerequisites));

        for (const group of course.prerequisites) {
            assert.ok(Array.isArray(group));
            assert.ok(group.length > 0);

            for (const code of group) {
                assert.ok(typeof code === 'string');
                assert.ok(code.trim().length > 0);
            }
        }
    }
});

test('prerequisite references exist or are documented', () => {
    const knownCourses = new Set(
        courses.map(course => course.code)
    );

    for (const course of courses) {
        for (const group of course.prerequisites) {
            for (const code of group) {
                assert.ok(
                    knownCourses.has(code) ||
                    externalPrerequisites.has(code),
                    `Unknown prerequisite: ${code}`
                );
            }
        }
    }
});

test('courses do not require themselves', () => {
    for (const course of courses) {
        assert.ok(
            !course.prerequisites.flat().includes(course.code),
            `Self prerequisite: ${course.code}`
        );
    }
});

// Real-course prerequisite scenarios

test('CSC 215 requires CSC 101', () => {
    assert.equal(eligible(getCourse('CSC 215'), []), false);
    assert.equal(
        eligible(getCourse('CSC 215'), ['CSC 101']),
        true
    );
});

test('CSC 220 accepts CSC 215', () => {
    assert.equal(
        eligible(getCourse('CSC 220'), ['CSC 215']),
        true
    );
});

test('CSC 220 accepts CSC 210 as an alternative', () => {
    assert.equal(
        eligible(getCourse('CSC 220'), ['CSC 210']),
        true
    );
});

test('CSC 230 requires programming and calculus', () => {
    assert.equal(
        eligible(getCourse('CSC 230'), ['CSC 215']),
        false
    );

    assert.equal(
        eligible(getCourse('CSC 230'), [
            'CSC 215', 'MATH 227'
        ]),
        true
    );
});

test('CSC 230 accepts the engineering pathway', () => {
    assert.equal(
        eligible(getCourse('CSC 230'), [
            'ENGR 213', 'MATH 227'
        ]),
        true
    );
});

test('CSC 340 requires both prerequisites', () => {
    assert.equal(
        eligible(getCourse('CSC 340'), ['CSC 220']),
        false
    );

    assert.equal(
        eligible(getCourse('CSC 340'), [
            'CSC 220', 'CSC 230'
        ]),
        true
    );
});

test('CSC 413 requires CSC 220 and CSC 317', () => {
    assert.equal(
        eligible(getCourse('CSC 413'), ['CSC 220']),
        false
    );

    assert.equal(
        eligible(getCourse('CSC 413'), [
            'CSC 220', 'CSC 317'
        ]),
        true
    );
});

test('completed courses are excluded from recommendations', () => {
    const results = recommend(courses, ['CSC 101']);

    assert.ok(
        results.every(course => course.code !== 'CSC 101')
    );
});

test('recommendations identify missing prerequisites', () => {
    const results = recommend(courses, ['CSC 220']);

    const course = results.find(
        item => item.code === 'CSC 340'
    );

    assert.equal(course.eligible, false);
    assert.deepEqual(course.missing, [['CSC 230']]);
});
