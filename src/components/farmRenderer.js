import { ANT_TYPES } from './ant.js';

const ANT_VISUALS = {
    [ANT_TYPES.FORAGER]: { color: '#d6a15e', label: 'Forager' },
    [ANT_TYPES.SCOUT]: { color: '#b85c38', label: 'Scout' },
};

const drawSoilBed = (ctx, width, height, soilGrains, nest) => {
    const lawn = ctx.createLinearGradient(0, 0, 0, height);
    lawn.addColorStop(0, '#557c38');
    lawn.addColorStop(0.48, '#4f7134');
    lawn.addColorStop(1, '#405f2d');
    ctx.fillStyle = lawn;
    ctx.fillRect(0, 0, width, height);

    const dirt = ctx.createRadialGradient(
        nest.x,
        nest.y,
        8,
        nest.x,
        nest.y,
        108,
    );
    dirt.addColorStop(0, '#80613f');
    dirt.addColorStop(0.38, '#77593a');
    dirt.addColorStop(0.72, '#6b5035');
    dirt.addColorStop(1, 'rgba(107, 80, 53, 0)');
    ctx.fillStyle = dirt;
    ctx.beginPath();
    ctx.ellipse(nest.x, nest.y, 112, 86, -0.12, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.globalAlpha = 0.26;
    ctx.fillStyle = '#9a7650';
    for (let index = 0; index < 54; index += 1) {
        const angle = (index * 2.399) % (Math.PI * 2);
        const radius = 18 + ((index * 17) % 76);
        const x = nest.x + Math.cos(angle) * radius;
        const y = nest.y + Math.sin(angle) * radius * 0.72;
        const size = 1.2 + (index % 4) * 0.55;
        ctx.beginPath();
        ctx.ellipse(x, y, size * 1.7, size, angle, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();

    ctx.save();
    ctx.lineCap = 'round';
    soilGrains.forEach((grain, index) => {
        if (index % 2 !== 0) return;

        const bladeCount = 10 + (index % 5);
        const tuftScale = 1.35 + (index % 6) * 0.16;
        for (let blade = 0; blade < bladeCount; blade += 1) {
            const angle = -1.2 + (blade / (bladeCount - 1)) * 2.4;
            const bladeHeight = (8 + ((blade * 7 + index) % 8)) * tuftScale;
            const tipX = grain.x + Math.sin(angle) * bladeHeight;
            const tipY = grain.y - Math.cos(angle) * bladeHeight;
            const bendX = grain.x + Math.sin(angle * 0.65) * bladeHeight * 0.45;
            const bendY = grain.y - bladeHeight * 0.55;

            ctx.strokeStyle = blade % 3 === 0
                ? 'rgba(50, 82, 32, 0.94)'
                : 'rgba(93, 130, 48, 0.92)';
            ctx.lineWidth = blade % 2 === 0 ? 1.45 : 1.15;
            ctx.beginPath();
            ctx.moveTo(grain.x, grain.y);
            ctx.quadraticCurveTo(bendX, bendY, tipX, tipY);
            ctx.stroke();
        }
    });

    for (let index = 0; index < 35; index += 1) {
        const x = (index * 137 + 53) % width;
        const y = (index * 91 + 67) % height;
        const clusterScale = 0.85 + (index % 4) * 0.16;
        const bladeCount = 8 + (index % 4);

        for (let blade = 0; blade < bladeCount; blade += 1) {
            const angle = -1.15 + (blade / (bladeCount - 1)) * 2.3;
            const bladeHeight = (7 + ((blade * 5 + index) % 6)) * clusterScale;
            const tipX = x + Math.sin(angle) * bladeHeight;
            const tipY = y - Math.cos(angle) * bladeHeight;
            const bendX = x + Math.sin(angle * 0.65) * bladeHeight * 0.45;
            const bendY = y - bladeHeight * 0.55;

            ctx.strokeStyle = blade % 3 === 0
                ? 'rgba(48, 79, 31, 0.9)'
                : 'rgba(101, 137, 52, 0.86)';
            ctx.lineWidth = blade % 2 === 0 ? 1.35 : 1.05;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.quadraticCurveTo(bendX, bendY, tipX, tipY);
            ctx.stroke();
        }
    }
    ctx.restore();

    soilGrains.forEach((grain) => {
        ctx.fillStyle = grain.color;
        ctx.beginPath();
        ctx.arc(grain.x, grain.y, grain.radius, 0, Math.PI * 2);
        ctx.fill();
    });
};

const drawTunnel = (ctx, tunnelSegments, scoutPath, established) => {
    if (tunnelSegments.length === 0 && scoutPath.length < 2) return;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = established ? 'rgba(43, 29, 18, 0.82)' : 'rgba(43, 29, 18, 0.58)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    tunnelSegments.forEach(({ start, end }) => {
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
    });
    ctx.stroke();
    ctx.strokeStyle = 'rgba(35, 24, 16, 0.82)';
    ctx.lineWidth = 5;
    ctx.stroke();

    if (scoutPath.length > 1) {
        ctx.beginPath();
        ctx.moveTo(scoutPath[0].x, scoutPath[0].y);
        for (let index = 1; index < scoutPath.length; index += 1) {
            ctx.lineTo(scoutPath[index].x, scoutPath[index].y);
        }
        ctx.strokeStyle = 'rgba(43, 29, 18, 0.58)';
        ctx.lineWidth = 8;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(35, 24, 16, 0.82)';
        ctx.lineWidth = 5;
        ctx.stroke();
    }

    ctx.restore();
};

const drawNest = (ctx, nest) => {
    const entranceRadius = 19;
    ctx.save();
    ctx.fillStyle = 'rgba(53, 35, 21, 0.34)';
    ctx.beginPath();
    ctx.ellipse(nest.x + 2, nest.y + 3, entranceRadius * 1.45, entranceRadius * 0.9, 0.18, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#5d442c';
    ctx.beginPath();
    ctx.arc(nest.x, nest.y, entranceRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#2a1b12';
    ctx.beginPath();
    ctx.ellipse(nest.x, nest.y + 1, entranceRadius * 0.66, entranceRadius * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(150, 112, 68, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(nest.x, nest.y, entranceRadius * 0.82, 0.2, Math.PI * 1.9);
    ctx.stroke();
    ctx.restore();
};

const drawFood = (ctx, food) => {
    if (food.amount <= 0) return;

    ctx.beginPath();
    ctx.arc(food.x, food.y, food.scentRadius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(134, 239, 172, 0.04)';
    ctx.fill();
    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = 'rgba(134, 239, 172, 0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.setLineDash([]);

    const remainingRatio = Math.max(0, Math.min(1, food.amount / food.maxAmount));
    const visiblePieces = Math.max(1, Math.ceil(remainingRatio * 12));
    const pileScale = 0.55 + remainingRatio * 0.45;

    ctx.save();
    ctx.translate(food.x, food.y);
    ctx.scale(pileScale, pileScale);

    ctx.fillStyle = '#8b582b';
    ctx.beginPath();
    ctx.ellipse(0, 3.5, 10.5, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#d7a44b';
    ctx.strokeStyle = '#70421f';
    ctx.lineWidth = 0.7;
    for (let index = 0; index < visiblePieces; index += 1) {
        const angle = index * 2.399;
        const radius = Math.sqrt(index / visiblePieces) * 8.5;
        const pieceX = Math.cos(angle) * radius;
        const pieceY = Math.sin(angle) * radius * 0.55;
        const pieceSize = 2.2 + (index % 3) * 0.55;

        ctx.beginPath();
        ctx.ellipse(
            pieceX,
            pieceY,
            pieceSize,
            pieceSize * 0.68,
            angle,
            0,
            Math.PI * 2,
        );
        ctx.fill();
        ctx.stroke();
    }

    ctx.fillStyle = '#f0d27b';
    ctx.beginPath();
    ctx.ellipse(-2.5, -2.5, 2.2, 1.35, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#d1fae5';
    ctx.font = '12px sans-serif';
    ctx.fillText(`Food ${food.amount}`, food.x - 22, food.y + food.radius + 16);
};

const drawAntLeg = (ctx, side, position, phase) => {
    const rootX = position;
    const rootY = side * 1.15;
    const swing = Math.sin(phase + position * 0.9 + (side > 0 ? Math.PI : 0));
    const middleX = rootX + position * 0.24;
    const middleY = side * (3.15 + swing * 0.55);
    const endX = rootX + position * 0.42 + swing * 0.25;
    const endY = side * (5.15 + swing * 0.7);

    ctx.beginPath();
    ctx.moveTo(rootX, rootY);
    ctx.quadraticCurveTo(middleX, middleY, endX, endY);
    ctx.stroke();
};

const drawAntGlyph = (
    ctx,
    x,
    y,
    type,
    radius = 3.5,
    heading = 0,
    gaitPhase = 0,
) => {
    const scale = radius / 3.5;
    const antennaSwing = Math.sin(gaitPhase * 0.7);
    const bodySway = Math.sin(gaitPhase) * 0.025;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(heading + bodySway);
    ctx.scale(scale, scale);

    ctx.strokeStyle = '#2b190f';
    ctx.lineWidth = 1.15;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    [-1, 1].forEach((side) => {
        [-2.5, 0, 2.5].forEach((position) => {
            drawAntLeg(ctx, side, position, gaitPhase);
        });
    });

    ctx.beginPath();
    ctx.ellipse(-6.4, 0, 3.4, 2.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, 0, 3.7, 2.35, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(5.5, 0, 2.7, 2.15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(6.2, -1.15);
    ctx.quadraticCurveTo(8.5, -3.1 - antennaSwing, 10.8, -4.2 - antennaSwing);
    ctx.moveTo(6.2, 1.15);
    ctx.quadraticCurveTo(8.5, 3.1 + antennaSwing, 10.8, 4.2 + antennaSwing);
    ctx.stroke();

    ctx.fillStyle = '#1f120b';
    ctx.beginPath();
    ctx.arc(6.35, -1.15, 0.42, 0, Math.PI * 2);
    ctx.arc(6.35, 1.15, 0.42, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
};

const drawAnts = (ctx, ants) => {
    const drawAnt = (ant) => {
        if (ant.nestOpacity <= 0) return;

        const visual = ANT_VISUALS[ant.type] ?? ANT_VISUALS[ANT_TYPES.FORAGER];
        ctx.save();
        ctx.globalAlpha = ant.nestOpacity;
        ctx.fillStyle = visual.color;
        drawAntGlyph(ctx, ant.x, ant.y, ant.type, 3.5, ant.heading, ant.gaitPhase);

        if (ant.hasFood) {
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.arc(ant.x + 4, ant.y - 4, 1.8, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    };

    ants.forEach(drawAnt);
};

const drawAntLegend = (ctx, width) => {
    const x = width - 302;
    ctx.fillStyle = 'rgba(20, 25, 20, 0.82)';
    ctx.fillRect(x, 12, 290, 26);
    ctx.font = '11px sans-serif';
    ctx.textBaseline = 'middle';

    [
        { type: ANT_TYPES.FORAGER, x: x + 12 },
        { type: ANT_TYPES.SCOUT, x: x + 76 },
    ].forEach(({ type, x: markerX }) => {
        const visual = ANT_VISUALS[type];
        ctx.fillStyle = visual.color;
        drawAntGlyph(ctx, markerX, 25, type, 3, 0, 0);
        ctx.fillStyle = '#f3f4f6';
        ctx.fillText(visual.label, markerX + 8, 25);
    });
};

export const createSoilGrains = (width, height) =>
    Array.from({ length: Math.min(240, Math.floor((width * height) / 4000)) }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: 0.5 + Math.random(),
        color: Math.random() > 0.5 ? 'rgba(221, 184, 132, 0.2)' : 'rgba(30, 20, 13, 0.22)',
    }));

export const renderFarm = (ctx, {
    width,
    height,
    nest,
    food,
    ants,
    tunnelSegments,
    scoutPath,
    tunnelEstablished,
    soilGrains,
}) => {
    drawSoilBed(ctx, width, height, soilGrains, nest);
    drawTunnel(ctx, tunnelSegments, scoutPath, tunnelEstablished);
    drawNest(ctx, nest);
    drawFood(ctx, food);
    drawAnts(ctx, ants);
    drawAntLegend(ctx, width);
};