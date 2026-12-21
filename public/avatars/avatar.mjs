export function createMayaAvatar(THREE) {
  const group = new THREE.Group();

  const white = new THREE.MeshStandardMaterial({color:0xe8f1ff,roughness:0.5});
  const black = new THREE.MeshStandardMaterial({color:0x111827,roughness:0.5});
  const blue = new THREE.MeshStandardMaterial({color:0x00cfff,emissive:0x006b99,emissiveIntensity:1.5});
  const skin = new THREE.MeshStandardMaterial({color:0xe9b99c});
  const hair = new THREE.MeshStandardMaterial({color:0x171321,roughness:0.9});

  function sphere(x,y,z,sx,sy,sz,mat) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1,24,16),mat);
    mesh.position.set(x,y,z);
    mesh.scale.set(sx,sy,sz);
    group.add(mesh);
    return mesh;
  }

  function limb(a,b,r1,r2,mat) {
    const start = new THREE.Vector3(...a);
    const end = new THREE.Vector3(...b);
    const direction = new THREE.Vector3().subVectors(end,start);
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(r2,r1,direction.length(),16),mat
    );
    mesh.position.copy(start).add(end).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());
    group.add(mesh);
    sphere(...a,r1,r1,r1,mat);
    sphere(...b,r2,r2,r2,mat);
  }

  // सिर, चेहरा और लंबे बाल
  sphere(0,1.66,0,0.23,0.29,0.22,skin);
  sphere(0,1.78,-0.055,0.245,0.27,0.22,hair);
  sphere(-0.19,1.59,-0.015,0.075,0.29,0.13,hair);
  sphere(0.19,1.59,-0.015,0.075,0.29,0.13,hair);
  sphere(0,1.36,0,0.075,0.12,0.08,skin);

  // इंसानी चेहरे की बारीकियाँ
  const eyeWhite = new THREE.MeshStandardMaterial({color:0xffffff});
  const iris = new THREE.MeshStandardMaterial({color:0x168cff,emissive:0x063b88});
  const pupil = new THREE.MeshStandardMaterial({color:0x080b18});
  const lips = new THREE.MeshStandardMaterial({color:0x9b5262});
  sphere(-0.09,1.68,0.195,0.055,0.035,0.025,eyeWhite);
  sphere(0.09,1.68,0.195,0.055,0.035,0.025,eyeWhite);
  sphere(-0.09,1.68,0.22,0.025,0.027,0.012,iris);
  sphere(0.09,1.68,0.22,0.025,0.027,0.012,iris);
  sphere(-0.09,1.68,0.231,0.012,0.019,0.008,pupil);
  sphere(0.09,1.68,0.231,0.012,0.019,0.008,pupil);
  limb([-0.15,1.74,0.18],[-0.045,1.75,0.19],0.012,0.012,hair);
  limb([0.045,1.75,0.19],[0.15,1.74,0.18],0.012,0.012,hair);
  sphere(0,1.61,0.22,0.025,0.045,0.025,skin);
  sphere(0,1.55,0.205,0.055,0.014,0.012,lips);
  sphere(-0.235,1.64,0,0.045,0.065,0.045,skin);
  sphere(0.235,1.64,0,0.045,0.065,0.045,skin);
  sphere(-0.19,1.82,0.015,0.07,0.16,0.12,hair);
  sphere(0.19,1.82,0.015,0.07,0.16,0.12,hair);

  // धड़ और भविष्यवादी सूट
  sphere(0,1.08,0,0.31,0.34,0.19,black);
  sphere(0,1.12,0.015,0.25,0.29,0.19,white);
  sphere(0,1.12,0.205,0.045,0.24,0.025,blue);
  sphere(0,0.86,0,0.27,0.15,0.18,black);
  sphere(0,0.87,0.18,0.13,0.035,0.025,blue);

  // हाथ
  limb([-0.29,1.28,0],[-0.43,0.92,0.02],0.085,0.055,white);
  limb([0.29,1.28,0],[0.43,0.92,0.02],0.085,0.055,white);
  sphere(-0.43,0.85,0.02,0.06,0.08,0.06,skin);
  sphere(0.43,0.85,0.02,0.06,0.08,0.06,skin);// पैर और जूते
  limb([-0.14,0.78,0],[-0.15,0.25,0],0.12,0.085,black);
  limb([0.14,0.78,0],[0.15,0.25,0],0.12,0.085,black);
  sphere(-0.15,0.12,0.07,0.12,0.08,0.22,white);
  sphere(0.15,0.12,0.07,0.12,0.08,0.22,white);
  sphere(-0.15,0.15,0.2,0.045,0.018,0.025,blue);
  sphere(0.15,0.15,0.2,0.045,0.018,0.025,blue);

  // नीली हेडसेट लाइट
  sphere(-0.23,1.66,0,0.035,0.09,0.035,blue);
  sphere(0.23,1.66,0,0.035,0.09,0.035,blue);return group;
}
