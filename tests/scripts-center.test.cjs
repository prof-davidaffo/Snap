const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../src/blocks.js'), 'utf8');
const center = source.slice(
    source.indexOf('ScriptsMorph.prototype.centerScripts ='),
    source.indexOf('ScriptsMorph.prototype.updateToolbar =')
);

function fixture() {
    function ScriptsMorph() {}
    function BlockMorph() {}
    function CommentMorph() {}
    function ScrollFrameMorph() {}
    const context = {ScriptsMorph, BlockMorph, CommentMorph, ScrollFrameMorph};
    vm.runInNewContext(center, context);
    const frame = new ScrollFrameMorph();
    const calls = [];
    frame.bounds = {center: () => ({subtract: () => ({x: 40, y: -25})})};
    frame.scrollX = n => calls.push(['x', n]);
    frame.scrollY = n => calls.push(['y', n]);
    frame.adjustScrollBars = () => calls.push(['adjust']);
    const scripts = new ScriptsMorph();
    scripts.parentThatIsA = () => frame;
    scripts.children = [];
    return {scripts, frame, calls, BlockMorph};
}

test('centering an empty workspace does nothing', () => {
    const f = fixture();
    f.scripts.centerScripts();
    assert.deepEqual(f.calls, []);
});

test('centering moves the viewport, not the blocks', () => {
    const f = fixture();
    const block = new f.BlockMorph();
    block.fullBounds = () => ({center: () => ({})});
    f.scripts.children.push(block);
    f.scripts.centerScripts();
    assert.deepEqual(f.calls, [['x', 40], ['y', -25], ['adjust']]);
});
