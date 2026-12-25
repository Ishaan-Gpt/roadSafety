# three.js, only the parts this page uses

`three.module.min.js` is three.js r188 (MIT, see `LICENSE`), bundled from the published `three` package with esbuild so that one file of 156 KB gzipped is enough. Nothing in it was changed.

To make it again, in an empty folder: `npm install three@0.188 esbuild`, save the lines below as `entry.js`, then

    npx esbuild entry.js --bundle --minify --format=esm --outfile=three.module.min.js

```js
export { WebGLRenderer, Scene, PerspectiveCamera, Camera, Mesh, Group, Object3D, Sprite, SpriteMaterial, InstancedMesh, SkinnedMesh, Skeleton, LineSegments, BufferGeometry, BufferAttribute, InstancedBufferGeometry, InstancedBufferAttribute, Float32BufferAttribute, Uint16BufferAttribute, PlaneGeometry, BoxGeometry, CylinderGeometry, SphereGeometry, IcosahedronGeometry, DodecahedronGeometry, OctahedronGeometry, TorusGeometry, RingGeometry, CircleGeometry, LatheGeometry, ExtrudeGeometry, CapsuleGeometry, TubeGeometry, QuadraticBezierCurve3, CatmullRomCurve3, Shape, MeshLambertMaterial, MeshBasicMaterial, ShaderMaterial, LineBasicMaterial, HemisphereLight, DirectionalLight, PointLight, Fog, Color, Vector2, Vector3, Vector4, Matrix4, Quaternion, Euler, CanvasTexture, Texture, WebGLRenderTarget, HalfFloatType, UnsignedByteType, LinearFilter, SRGBColorSpace, LinearSRGBColorSpace, NoColorSpace, RepeatWrapping, DoubleSide, BackSide, FrontSide, AdditiveBlending, NormalBlending, NoToneMapping, PCFShadowMap, DynamicDrawUsage, Frustum, REVISION } from 'three';
export { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
```
