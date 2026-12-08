# 3D Asset Licences, Attribution & Optimization Manifest

All external 3D assets, HDRIs, and PBR textures used in this portfolio are strictly **free** (`CC0-1.0` or `CC-BY-4.0`). No paid, subscription, trial, watermarked, or unlicensed assets are included.

## 1. Ready & Bundled CC0 Assets (No Attribution Required, Credited for Transparency)

### 3D Models (Poly Haven — CC0 1.0)
| Asset ID | Asset Name | Source | Licence | Raw Size | Optimized GLB | Triangles (Before → After) | Optimization Applied |
|---|---|---|---|---:|---:|---|---|
| `model_lounge_chair` | Modern Arm Chair 01 | https://polyhaven.com/a/modern_arm_chair_01 | CC0 1.0 | 2,634.8 KB | 579.9 KB | 8,916 → 8,916 | 1K textures, dedup, prune, Draco |
| `model_coffee_table_01` | Modern Coffee Table 01 | https://polyhaven.com/a/modern_coffee_table_01 | CC0 1.0 | 1,300.1 KB | 263.7 KB | 4,504 → 4,504 | 1K textures, dedup, prune, Draco |
| `model_coffee_table_02` | Modern Coffee Table 02 | https://polyhaven.com/a/modern_coffee_table_02 | CC0 1.0 | 2,886.5 KB | 488.3 KB | 13,645 → 13,645 | 1K textures, dedup, prune, Draco |
| `model_potted_plant_02` | Potted Plant 02 | https://polyhaven.com/a/potted_plant_02 | CC0 1.0 | 2,572.9 KB | 823.5 KB | 69,806 → 18,911 | Meshopt simplify (0.25), 1K textures, Draco |
| `model_potted_plant_04` | Potted Plant 04 | https://polyhaven.com/a/potted_plant_04 | CC0 1.0 | 2,072.9 KB | 519.0 KB | 8,929 → 8,929 | 1K textures, dedup, prune, Draco |
| `model_terrace_set` | Outdoor Table Chair Set 01 | https://polyhaven.com/a/outdoor_table_chair_set_01 | CC0 1.0 | 1,213.3 KB | 733.0 KB | 9,828 → 9,828 | 1K textures, dedup, prune, Draco |

### HDRIs (Poly Haven — CC0 1.0)
| Asset ID | Name | Source | Resolution | Size | Role |
|---|---|---|---|---:|---|
| `hdri_daylight` | Kloofendal 48d Partly Cloudy (Pure Sky) | https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky | 1K `.hdr` | 1,401.5 KB | Light mode sky & IBL |
| `hdri_reflections` | Canary Wharf | https://polyhaven.com/a/canary_wharf | 1K `.hdr` | 1,619.5 KB | Urban glass reflection PMREM |
| `hdri_dusk` | Kloppenheim 06 (Pure Sky) | https://polyhaven.com/a/kloppenheim_06_puresky | 1K `.hdr` | 1,145.7 KB | Dark mode dusk sky & IBL |

### Architectural PBR Materials (ambientCG — CC0 1.0)
| Asset ID | Material | Source | Raw 2K JPG ZIP | Optimized 1K WebP Set | Maps Included |
|---|---|---|---:|---:|---|
| `pbr_travertine` | Travertine 009 | https://ambientcg.com/view?id=Travertine009 | 8,902.6 KB | 93.9 KB | color, normal, roughness |
| `pbr_concrete` | Concrete 034 | https://ambientcg.com/view?id=Concrete034 | 10,350.3 KB | 289.8 KB | color, normal, roughness |
| `pbr_wood_oak` | Wood Floor 051 | https://ambientcg.com/view?id=WoodFloor051 | 16,042.2 KB | 158.6 KB | color, normal, roughness |
| `pbr_paving` | Paving Stones 153 | https://ambientcg.com/view?id=PavingStones153 | 13,908.9 KB | 534.1 KB | color, normal, roughness |
| `pbr_metal_bronze` | Metal 049 A | https://ambientcg.com/view?id=Metal049A | 7,020.4 KB | 11.9 KB | color, normal, roughness, metalness |
| `pbr_facade_context` | Facade 021 A | https://ambientcg.com/view?id=Facade021A | 13,782.4 KB | 267.3 KB | color, normal, roughness, metalness |

## 2. Rejected After Raw-File Inspection (Too Heavy for Real-Time WebGL)
- **Jacaranda Tree** (Poly Haven): Raw 1K glTF measured **209.6 MB / 3,863,832 triangles** — rejected for WebGL/integrated GPU safety.
- **Tree Small 02** (Poly Haven): Raw 1K glTF measured **98.6 MB / 2,062,487 triangles** — rejected for WebGL/integrated GPU safety.

## 3. Pending Manual Download — Sketchfab CC-BY 4.0 Assets (Attribution Required)
Sketchfab requires a free logged-in account to download `.glb` archives. Once downloaded and Draco-compressed into `public/models/<id>.glb`, flip `availability` in `src/three/assets/assetManifest.ts` from `'pending_manual_download'` to `'ready'`.

1. **Modern stair mono stringer and maple treads** — by `www.3dstairdesign.com` — CC-BY 4.0 — https://sketchfab.com/3d-models/modern-stair-mono-stringer-and-maple-treads-2041f43087c547ed9a3013b0152bd332
2. **Modern Reception Desk | Marble, Wood & Metal Tri** — by `CG Lads` — CC-BY 4.0 — https://sketchfab.com/3d-models/modern-reception-desk-marble-wood-metal-tri-e249711a3f8747baaaa37d606bc36d82
3. **Modern Wood Executive Desk** — by `JohnnyP` — CC-BY 4.0 — https://sketchfab.com/3d-models/modern-wood-executive-desk-395c6e2b13bc4e8fab28ba430dd2a3ed
4. **Office Chair** — by `AK STUDIO` — CC-BY 4.0 — https://sketchfab.com/3d-models/office-chair-2206e982ea5f40b5be49390308de2db3
5. **[FREE] Atlanta, Corperate Office Building** — by `99.Miles` — CC-BY 4.0 — https://sketchfab.com/3d-models/free-atlanta-corperate-office-building-d96380fb001345cca9a9be121f3e43d5
6. **[FREE] London Skyscraper** — by `99.Miles` — CC-BY 4.0 — https://sketchfab.com/3d-models/free-london-skyscraper-52b73f6ea18a440cb42734840d5edc72
