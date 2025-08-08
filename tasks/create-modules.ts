import "dotenv/config";
import { get, put, post } from "../canvas-functions/internals/canvas-http";
import { IT2053C_Modules } from "../data/IT2053C-modules";
import { IT3049C_Modules } from "../data/IT3049C-modules";

async function main() {
  const IT2053C_Course_ID = "1792198";
  const IT3049C_Course_ID = "1807548";

  // const courseModules = await get(`/courses/${IT2053C_Course_ID}/modules?per_page=100`);
  // console.log(await courseModules.json());

  for (const module of IT3049C_Modules) {
    console.log(module.name);
    try {
    const response = await post(`/courses/${IT3049C_Course_ID}/modules/`, {
      'module': {
        'name': module.name,
        'position': module.position,
        'unlock_at': module.unlock_at,
        'require_sequential_progress': module.require_sequential_progress
        }
      });
    } catch (error) {
      console.error(error);
    }
  }

}

main().catch(console.error);