import type { Plan } from "../src/plan";
export const fixture: Plan = {
  concept: {
    audience: "QA",
    objective: "Проверка",
    premise: "Глифы",
    arc: "Тест",
    artDirection: "Контраст",
    sound: "Тишина",
  },
  fps: 30,
  format: "square",
  palette: { ink: "#FCFAF6", paper: "#101722", accent: "#82EBCD" },
  scenes: [
    {
      id: "test",
      from: 0,
      to: 1,
      hit: 0,
      beat: "Контроль",
      visual: "Статичная таблица",
      motivation: "Проверка вёрстки",
      template: "statement",
      motion: "still",
      transition: "cut",
      title: "Аа Бб Ёё",
      detail: "0123456789",
    },
  ],
  audio: [],
};
