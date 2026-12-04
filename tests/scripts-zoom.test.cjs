const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../src/blocks.js'), 'utf8');
const method = source.slice(
    source.indexOf('ScriptsMorph.prototype.zoomScriptsBy ='),
    source.indexOf('ScriptsMorph.prototype.centerScripts =')
);

function fixture(scale = 1) {
    function ScriptsMorph() {}
    function IDE_Morph() {}
    const SyntaxElementMorph = function () {};
    SyntaxElementMorph.prototype.scale = scale;
    vm.runInNewContext(method, {ScriptsMorph, IDE_Morph, SyntaxElementMorph,
        localize: x => x, Math});
    const scripts = new ScriptsMorph();
    const calls = [];
    const ide = {stage: {threads: {processes: []}, children: []},
        showMessage: text => calls.push(['message', text]),
        setBlocksScale: (value, save, done) => calls.push(['zoom', value, done])};
    scripts.parentThatIsA = () => ide;
    return {scripts, ide, calls};
}

test('zoom applies a bounded scale and ignores repeated input while loading', () => {
    const f = fixture();
    f.scripts.zoomScriptsBy(1.2);
    assert.equal(f.calls[0][1], 1.2);
    f.scripts.zoomScriptsBy(1.2);
    assert.equal(f.calls.length, 1);
    f.calls[0][2]();
    assert.equal(f.ide.scriptsZoomPending, false);
});

test('zoom never reloads a project with running scripts', () => {
    const f = fixture(2);
    f.ide.stage.threads.processes.push({});
    f.scripts.zoomScriptsBy(1.2);
    assert.equal(f.calls[0][0], 'message');
    assert.equal(f.calls.length, 1);
});

test('zoom does not discard temporary sprite clones', () => {
    const f = fixture(2);
    f.ide.stage.children.push({isTemporary: true});
    f.scripts.zoomScriptsBy(1.2);
    assert.equal(f.calls[0][0], 'message');
    assert.equal(f.calls.length, 1);
});

test('zoom respects the existing lower and upper block-size limits', () => {
    const lower = fixture(1);
    lower.scripts.zoomScriptsBy(0.5);
    assert.equal(lower.calls.length, 0);
    const upper = fixture(12);
    upper.scripts.zoomScriptsBy(2);
    assert.equal(upper.calls.length, 0);
});
