import "dotenv/config";
import { get, put } from "./canvas-functions/internals/canvas-http";
import { IT2053C_Modules } from "./IT2053C-modules";

async function main() {
  const IT2053C_Course_ID = "1792198";

  // const courseModules = await get(`/courses/${IT2053C_Course_ID}/modules?per_page=100`);
  // console.log(await courseModules.json());

  for (const module of IT2053C_Modules) {
    await put(`/courses/${IT2053C_Course_ID}/modules/${module.id}`, {
      'module': {
        'name': module.name,
        'position': module.position,
        'unlock_at': module.unlock_at,
        'require_sequential_progress': module.require_sequential_progress,
        'publish_final_grade': module.publish_final_grade,
        'prerequisite_module_ids': module.prerequisite_module_ids,
        'published': module.published,
      }
    });
  }

}

main().catch(console.error);