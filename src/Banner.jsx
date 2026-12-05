import React, { useEffect, useRef } from "react";
export default function Banner({ count, regions }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current,
      ctx = canvas.getContext("2d");
    canvas.width = 520;
    canvas.height = 310;
    ctx.scale(2, 2);
    function polygon(points, fill, stroke) {
      ctx.beginPath();
      points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }
    function lines(points, color, width = 0.7) {
      ctx.beginPath();
      points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
    ctx.fillStyle = "#d9c891";
    ctx.beginPath();
    ctx.arc(196, 39, 18, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 5; i++)
      lines(
        [
          [172, 41 + i * 3],
          [219, 41 + i * 3],
        ],
        "#70917c",
        0.7,
      );
    polygon(
      [
        [5, 121],
        [57, 91],
        [78, 94],
        [130, 46],
        [136, 49],
        [143, 41],
        [147, 45],
        [155, 52],
        [179, 77],
        [194, 83],
        [222, 64],
        [260, 87],
        [260, 155],
        [5, 155],
      ],
      "#63816e",
    );
    for (let i = 0; i < 8; i++)
      lines(
        [
          [143 + i, 46 + i * 2],
          [130 + i * 4, 65 + i * 2],
          [103 + i * 3, 88 + i * 3],
          [80 + i * 4, 104 + i * 3],
        ],
        "#93a995",
      );
    polygon(
      [
        [0, 132],
        [27, 125],
        [54, 121],
        [68, 113],
        [88, 115],
        [109, 104],
        [137, 99],
        [161, 91],
        [180, 91],
        [208, 82],
        [230, 75],
        [260, 80],
        [260, 155],
        [0, 155],
      ],
      "#476f5e",
    );
    for (let i = 0; i < 7; i++)
      lines(
        [
          [0, 147 + i * 2],
          [50, 129 + i * 3],
          [99, 123 + i * 3],
          [150, 105 + i * 3],
          [205, 93 + i * 3],
          [260, 87 + i * 3],
        ],
        "#628573",
      );
    polygon(
      [
        [0, 150],
        [52, 136],
        [90, 136],
        [133, 125],
        [170, 125],
        [194, 114],
        [226, 121],
        [260, 109],
        [260, 155],
        [0, 155],
      ],
      "#315544",
    );
    function tree(x, y, h) {
      lines(
        [
          [x, y],
          [x, y - h],
        ],
        "#b0baa0",
      );
      for (let j = 0; j < 3; j++) {
        const yy = y - h + j * h * 0.21;
        polygon(
          [
            [x, yy],
            [x - h * 0.17 - j, yy + h * 0.41],
            [x + h * 0.17 + j, yy + h * 0.41],
          ],
          "#638371",
          "#839781",
        );
      }
    }
    [
      [145, 132, 24],
      [151, 130, 18],
      [224, 128, 26],
      [236, 128, 33],
      [247, 126, 24],
      [104, 145, 19],
      [113, 142, 22],
    ].forEach((v) => tree(...v));
    const cream = "#e7e3bf",
      shade = "#aab79d",
      ink = "#708c79",
      gold = "#c9b271";
    polygon(
      [
        [181, 129],
        [186, 125],
        [208, 125],
        [213, 129],
      ],
      cream,
      ink,
    );
    polygon(
      [
        [185, 124],
        [188, 120],
        [205, 120],
        [209, 124],
      ],
      shade,
      ink,
    );
    polygon(
      [
        [190, 120],
        [191, 99],
        [202, 99],
        [204, 120],
      ],
      cream,
      ink,
    );
    polygon(
      [
        [197, 99],
        [202, 99],
        [204, 120],
        [198, 120],
      ],
      shade,
    );
    polygon(
      [
        [188, 99],
        [188, 96],
        [205, 96],
        [205, 99],
      ],
      cream,
      ink,
    );
    polygon(
      [
        [191, 96],
        [194, 72],
        [199, 72],
        [202, 96],
      ],
      cream,
      ink,
    );
    polygon(
      [
        [197, 73],
        [199, 72],
        [202, 96],
        [198, 96],
      ],
      shade,
    );
    polygon(
      [
        [192, 72],
        [192, 69],
        [201, 69],
        [201, 72],
      ],
      gold,
      ink,
    );
    polygon(
      [
        [194, 68],
        [196.6, 53],
        [199, 68],
      ],
      gold,
      ink,
    );
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.arc(196.5, 53, 1.6, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 6; i++)
      lines(
        [
          [161 - i * 4, 135 + i * 2],
          [222 + i * 2, 134 + i * 2],
        ],
        "#65816a",
      );
    for (const [x, y] of [
      [122, 29],
      [127, 27],
      [172, 33],
      [211, 24],
    ])
      lines(
        [
          [x - 3, y - 1],
          [x, y + 1],
          [x + 3, y - 2],
        ],
        "#b4c1a8",
        0.9,
      );
  }, []);
  return (
    <div className="banner">
      <canvas aria-hidden="true" ref={ref} />
      <div className="banner-copy">
        <div className="banner-loc">
          <span /> YOGYAKARTA
        </div>
        <h1>
          Jelajah kopi<span>.</span>
        </h1>
        <p>
          {count} tempat <i /> {regions} wilayah
        </p>
      </div>
    </div>
  );
}
