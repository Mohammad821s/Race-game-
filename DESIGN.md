# Dusk Marina
The standard game lives here. The Mach 5 sandbox is a separate project.

The spline and scoring logic are in dist/circuit.js. Six drivers start abreast at station zero. Each run requires 180 ordered passes over two laps. The fixed-step integrator advances in 1/120 s steps. Oriented rectangular footprints use the separating axis theorem, a minimum separation correction and bounded friction and restitution impulses. Roadside hotels are solid. Palms, lights and distant skyline meshes are scenery.

Run node physics.mjs for contact, racing, off-road and checkpoint tests. Run node verify.mjs to validate the Meshopt and plain GLB files. Run node assist.mjs to test steering assist and finish replays.

The studio loads original model materials on first use. Nonfactory swatches affect only designated body surfaces. The software renderer rasterizes garage views on demand and caches rear views for the race. The WebGL path uses a planar road reflection, detailed towers, instanced palms, abstracted light pools and full 3D vehicles. Car specifications are gameplay choices.
