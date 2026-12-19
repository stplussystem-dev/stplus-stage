/* Geometry is exported from the original SKP files in metres, Y up. */
(function () {
  function decode(text) {
    var bytes = Uint8Array.from(atob(text), function (c) { return c.charCodeAt(0); });
    return new Float32Array(bytes.buffer);
  }
  var cache = {};
  function prepare(name, unit) {
    var source = STAGE_MODELS[name], batches = {}, result = [];
    source.parts.forEach(function (part) {
      var batch = batches[part.material] || (batches[part.material] = { position: [], normal: [], uv: [] });
      ['position', 'normal', 'uv'].forEach(function (key) { batch[key].push(decode(part[key])); });
    });
    Object.keys(batches).forEach(function (id) {
      var data = batches[id], geo = new THREE.BufferGeometry();
      ['position', 'normal', 'uv'].forEach(function (key) {
        var length = data[key].reduce(function (n, a) { return n + a.length; }, 0);
        var values = new Float32Array(length), offset = 0;
        data[key].forEach(function (a) { values.set(a, offset); offset += a.length; });
        if (key === 'position') for (var i = 0; i < values.length; i++) values[i] /= unit;
        geo.setAttribute(key, new THREE.BufferAttribute(values, key === 'uv' ? 2 : 3));
      });
      var m = source.materials[id], metal = name !== 'Sang' && (!m.name || m.name.indexOf('Blacktop') < 0);
      var color = new THREE.Color().setRGB(m.color[0]/255, m.color[1]/255, m.color[2]/255).convertSRGBToLinear();
      var mat = new THREE.MeshStandardMaterial({color: color, side: THREE.DoubleSide,
        roughness: metal ? 0.29 : 0.9, metalness: metal ? 0.72 : 0,
        transparent: m.alpha < 1, opacity: m.alpha});
      // The source floor has coplanar inset and frame faces. Keep the inset
      // visible without changing any source dimensions.
      if (name === 'floor' && !metal) {
        mat.polygonOffset = true; mat.polygonOffsetFactor = -1; mat.polygonOffsetUnits = -1;
      }
      if (m.texture) {
        mat.map = new THREE.TextureLoader().load(m.texture);
        mat.map.encoding = THREE.sRGBEncoding;
        mat.map.wrapS = mat.map.wrapT = THREE.RepeatWrapping;
        mat.color.set(0xffffff);
      }
      geo.userData.originalPosition = geo.attributes.position.array.slice();
      geo.userData.originalNormal = geo.attributes.normal.array.slice();
      result.push({geometry: geo, material: mat});
    });
    cache[name] = result;
    return result;
  }
  window.StageAssets = {
    prepare: prepare,
    studioEnvironment: function(renderer) {
      var faces = [];
      for (var i = 0; i < 6; i++) {
        var canvas = document.createElement('canvas'); canvas.width = canvas.height = 128;
        var ctx = canvas.getContext('2d'), gradient = ctx.createLinearGradient(0,0,0,128);
        gradient.addColorStop(0,'#e8edf4'); gradient.addColorStop(0.5,'#8b97a7'); gradient.addColorStop(1,'#454f5e');
        ctx.fillStyle = gradient; ctx.fillRect(0,0,128,128);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(i % 2 ? 76 : 14,8,26,100);
        faces.push(canvas);
      }
      var cube = new THREE.CubeTexture(faces); cube.encoding = THREE.sRGBEncoding; cube.needsUpdate = true;
      var generator = new THREE.PMREMGenerator(renderer), target = generator.fromCubemap(cube);
      generator.dispose(); cube.dispose();
      return target;
    },
    // Only the exposed lower tube changes length. The base/nut stays grounded;
    // every vertex above the lower clamp translates by exactly the same delta.
    setHeight: function (cm, unit) {
      var delta = cm / 100 - STAGE_MODELS.floor.size[1] - STAGE_MODELS.ka.size[1];
      var start = 0.048090756672, end = 0.148090756672;
      var stretch = 1 + delta / (end - start);
      if (stretch <= 0) throw new RangeError('Height is below the rigid frame minimum');
      cache.ka.forEach(function (part) {
        var geo = part.geometry, pos = geo.attributes.position, normal = geo.attributes.normal;
        var original = geo.userData.originalPosition, ns = geo.userData.originalNormal;
        for (var i = 0; i < pos.count; i++) {
          var y = original[i*3+1] * unit;
          var weight = Math.max(0, Math.min(1, (y-start)/(end-start)));
          pos.setY(i, (y + delta * weight) / unit);
          var nx = ns[i*3], ny = ns[i*3+1], nz = ns[i*3+2];
          if (y > start && y < end) ny /= stretch;
          var length = Math.hypot(nx,ny,nz) || 1;
          normal.setXYZ(i,nx/length,ny/length,nz/length);
        }
        pos.needsUpdate = normal.needsUpdate = true;
        geo.computeBoundingBox(); geo.computeBoundingSphere();
      });
    },
    group: function (name) {
      var group = new THREE.Group();
      cache[name].forEach(function (p) {
        var mesh = new THREE.Mesh(p.geometry,p.material);
        mesh.castShadow = mesh.receiveShadow = true; group.add(mesh);
      });
      return group;
    },
    instances: function (name, matrices, parent) {
      cache[name].forEach(function (part) {
        var mesh = new THREE.InstancedMesh(part.geometry,part.material,matrices.length);
        matrices.forEach(function (matrix,i) { mesh.setMatrixAt(i,matrix); });
        mesh.instanceMatrix.needsUpdate = true;
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        parent.add(mesh);
      });
    }
  };
})();
