import { Game } from "./game.js";

const canvas = document.getElementById("gameCanvas");

if (!canvas) {
  throw new Error("Could not find #gameCanvas element.");
}

const game = new Game(canvas);
game.start();
