const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../src/gui.js'), 'utf8');
const layout = source.slice(
    source.indexOf('IDE_Morph.prototype.useMobileLayout ='),
    source.indexOf('IDE_Morph.prototype.fixLayout =')
);

function fixture(width, height) {
    function Point(x, y) { this.x = x; this.y = y; }
    class Pane {
        constructor(w = 0, h = 0) {
            this.x = 0; this.y = 0; this.w = w; this.h = h;
            this.visible = true;
        }
        left() { return this.x; }
        right() { return this.x + this.w; }
        top() { return this.y; }
        bottom() { return this.y + this.h; }
        width() { return this.w; }
        height() { return this.h; }
        center() { return new Point(this.x + this.w / 2, this.y + this.h / 2); }
        topRight() { return new Point(this.right(), this.top()); }
        bottomLeft() { return new Point(this.left(), this.bottom()); }
        position() { return new Point(this.x, this.y); }
        setPosition(p) { this.x = p.x; this.y = p.y; }
        setLeft(x) { this.x = x; }
        setRight(x) { this.x = x - this.w; }
        setTop(y) { this.y = y; }
        setBottom(y) { this.y = y - this.h; }
        setWidth(w) { this.w = w; }
        setHeight(h) { this.h = h; }
        setCenter(p) { this.x = p.x - this.w / 2; this.y = p.y - this.h / 2; }
        show() { this.visible = true; }
        hide() { this.visible = false; }
        fixLayout() {}
    }
    class IDE_Morph extends Pane {}
    class PushButtonMorph extends Pane {
        constructor(target, action) { super(70, 32); this.action = action; }
    }
    const window = {innerWidth: width, innerHeight: height,
        matchMedia: () => ({matches: true})};
    vm.runInNewContext(layout, {IDE_Morph, Point, PushButtonMorph,
        localize: x => x, window});
    const ide = new IDE_Morph(width, height);
    ide.config = {};
    ide.padding = 5;
    ide.currentTab = 'scripts';
    ide.paletteWidth = 200;
    ide.add = () => {};
    ide.logo = new Pane(200, 28);
    ide.controlBar = new Pane(0, 28);
    for (const key of ['projectButton', 'cloudButton', 'settingsButton',
        'appModeButton', 'startButton', 'pauseButton', 'stopButton',
        'stageSizeButton', 'steppingButton', 'steppingSlider']) {
        ide.controlBar[key] = new Pane(36, 20);
    }
    ide.stage = new Pane();
    ide.stage.dimensions = new Point(480, 360);
    ide.stage.setScale = scale => {
        ide.stage.w = 480 * scale; ide.stage.h = 360 * scale;
    };
    for (const key of ['stageHandle', 'paletteHandle', 'corralBar', 'corral',
        'spriteBar', 'spriteEditor', 'categories', 'palette']) {
        ide[key] = new Pane(0, key === 'categories' ? 100 : 28);
    }
    ide.spriteEditor.contents = {adjustBounds() {}};
    ide.fixLayout = () => ide.fixMobileLayout();
    return ide;
}

for (const [width, height] of [[320, 568], [390, 844], [844, 390]]) {
    test(`mobile layout keeps stage and editor visible at ${width}x${height}`, () => {
        const ide = fixture(width, height);
        assert.equal(ide.useMobileLayout(), true);
        ide.fixMobileLayout();
        assert.ok(ide.stage.right() <= width);
        assert.ok(ide.stage.bottom() < ide.spriteEditor.top());
        assert.ok(ide.spriteEditor.bottom() <= height);
        assert.ok(ide.spriteEditor.height() > 0);
        assert.equal(ide.palette.visible, false);
        ide.mobilePaletteButton.action();
        assert.equal(ide.palette.visible, true);
        assert.ok(ide.palette.right() < ide.spriteEditor.right());
        assert.ok(ide.palette.top() >= ide.stage.bottom());
    });
}

test('presentation and restricted configurations retain their layout', () => {
    const ide = fixture(390, 844);
    ide.isAppMode = true;
    assert.equal(ide.useMobileLayout(), false);
    ide.isAppMode = false;
    ide.config.noPalette = true;
    assert.equal(ide.useMobileLayout(), false);
});
