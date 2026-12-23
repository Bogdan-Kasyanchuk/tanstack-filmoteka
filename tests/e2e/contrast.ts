import type { Page } from '@playwright/test';

// Контраст тексту з тим, що справді намальовано під ним (polish-a11y-perf, D11).
// axe рахує лише суцільні фони, а поверх картинки чи градієнта каже «не
// визначено». Тому тут — пікселями: зробити текст прозорим, зняти сторінку і
// порівняти колір кожного рядка тексту з фоном на його місці.

export type LowContrast = {
    text: string,
    // Найгірше місце: 5-й перцентиль, тож поодинокі пікселі не рахуються.
    contrast: number,
    required: number
};

type Line = {
    text: string,
    // Непрозорий колір і окремо прозорість — з урахуванням `opacity` предків.
    rgb: [ number, number, number ],
    alpha: number,
    required: number,
    x: number,
    y: number,
    width: number,
    height: number
};

// Читається в браузері: рядки видимого тексту в координатах сторінки.
function collectLines(): Line[] {
    const SKIP = '[aria-hidden="true"], [aria-disabled="true"], :disabled, [inert], script, style, noscript, title';
    const pixel = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;

    // Обчислений колір буває в oklab() чи color(): канвас зводить усе до sRGB.
    const toRgba = (color: string) => {
        pixel.clearRect(0, 0, 1, 1);
        pixel.fillStyle = color;
        pixel.fillRect(0, 0, 1, 1);

        return pixel.getImageData(0, 0, 1, 1).data;
    };

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const lines: Line[] = [];

    while (walker.nextNode()) {
        const node = walker.currentNode;
        const element = node.parentElement!;
        const text = node.textContent!.trim();

        if (!text || element.closest(SKIP) || !element.checkVisibility({ opacityProperty: true, visibilityProperty: true })) {
            continue;
        }

        const style = getComputedStyle(element);
        const [ red, green, blue, colorAlpha ] = toRgba(style.color);
        const size = parseFloat(style.fontSize);
        const isLarge = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
        // Видима частина: `line-clamp`, `truncate` і ряди, що гортаються, обрізають текст.
        const clip = { left: 0, top: -Infinity, right: document.documentElement.clientWidth, bottom: Infinity };
        let alpha = colorAlpha! / 255;

        for (let parent: Element | null = element; parent && parent !== document.body; parent = parent.parentElement) {
            const parentStyle = getComputedStyle(parent);

            alpha *= Number(parentStyle.opacity);

            if (parentStyle.overflowX !== 'visible') {
                const box = parent.getBoundingClientRect();

                clip.left = Math.max(clip.left, box.left);
                clip.top = Math.max(clip.top, box.top);
                clip.right = Math.min(clip.right, box.right);
                clip.bottom = Math.min(clip.bottom, box.bottom);
            }
        }

        const range = document.createRange();

        range.selectNodeContents(node);

        for (const box of range.getClientRects()) {
            const x = Math.max(box.left, clip.left);
            const y = Math.max(box.top, clip.top);
            const width = Math.min(box.right, clip.right) - x;
            const height = Math.min(box.bottom, clip.bottom) - y;

            // `sr-only` — 1 × 1.
            if (width < 2 || height < 2) {
                continue;
            }

            lines.push({
                text: text.slice(0, 60),
                rgb: [ red!, green!, blue! ],
                alpha,
                required: isLarge ? 3 : 4.5,
                x: x + window.scrollX,
                y: y + window.scrollY,
                width,
                height
            });
        }
    }

    return lines;
}

// Читається на порожній сторінці: знімок — у канвас, під кожним рядком — найгірше місце.
async function measure({ lines, png }: { lines: Line[], png: string }): Promise<LowContrast[]> {
    const image = new Image();

    image.src = `data:image/png;base64,${ png }`;
    await image.decode();

    const canvas = document.createElement('canvas');

    canvas.width = image.width;
    canvas.height = image.height;

    const context = canvas.getContext('2d', { willReadFrequently: true })!;

    context.drawImage(image, 0, 0);

    const linear = (value: number) => (value <= 0.04045 * 255 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4);
    const luminance = (red: number, green: number, blue: number) => 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);

    return lines.flatMap(line => {
        const { data } = context.getImageData(Math.round(line.x), Math.round(line.y), Math.round(line.width), Math.round(line.height));
        const ratios: number[] = [];

        for (let index = 0; index < data.length; index += 4) {
            const under = [ data[ index ]!, data[ index + 1 ]!, data[ index + 2 ]! ] as const;
            const over = line.rgb.map((channel, place) => channel * line.alpha + under[ place ]! * (1 - line.alpha)) as [ number, number, number ];
            const [ dark, light ] = [ luminance(...under), luminance(...over) ].sort((a, b) => a - b) as [ number, number ];

            ratios.push((light + 0.05) / (dark + 0.05));
        }

        const contrast = ratios.sort((a, b) => a - b)[ Math.floor(ratios.length * 0.05) ]!;

        return contrast < line.required ? [ { text: line.text, contrast: Math.round(contrast * 100) / 100, required: line.required } ] : [];
    });
}

export async function lowContrastText(page: Page): Promise<LowContrast[]> {
    // Плаваюче (таб-бар, «нагору») накрило б випадковий текст посеред сторінки;
    // `content-visibility` не малює того, що за екраном.
    await page.addStyleTag({ content: '*{content-visibility:visible!important}.fixed{display:none!important}' });
    await page.evaluate(async () => {
        for (const image of document.images) {
            image.loading = 'eager';
        }

        await document.fonts.ready;
        await Promise.all([ ...document.images ].map(image => image.decode().catch(() => undefined)));
    });

    const lines = await page.evaluate(collectLines);

    // Тінь тексту лишається: вона — частина фону під ним.
    await page.addStyleTag({ content: '*,*::before,*::after{color:transparent!important;-webkit-text-fill-color:transparent!important;text-decoration:none!important;transition:none!important}' });

    const png = (await page.screenshot({ fullPage: true, animations: 'disabled', scale: 'css' })).toString('base64');
    const blank = await page.context().newPage();
    const failures = await blank.evaluate(measure, { lines, png });

    await blank.close();

    return failures;
}
