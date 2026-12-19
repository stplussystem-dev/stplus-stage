/* A fully volumetric, stylized reference person. Coordinates are metres. */
(function () {
  window.createStagePerson = function (unit, height) {
    var group = new THREE.Group();
    group.name = 'Youth — white shirt, charcoal trousers, white sneakers';
    var skin = new THREE.MeshStandardMaterial({color:0xc99670,roughness:0.76});
    var shirt = new THREE.MeshStandardMaterial({color:0xf4f2eb,roughness:0.88});
    var shirtDetail = new THREE.MeshStandardMaterial({color:0xd9d8d2,roughness:0.9});
    var trousers = new THREE.MeshStandardMaterial({color:0x30343c,roughness:0.92});
    var seam = new THREE.MeshStandardMaterial({color:0x42464d,roughness:0.94});
    var hair = new THREE.MeshStandardMaterial({color:0x201b19,roughness:0.86});
    var rubber = new THREE.MeshStandardMaterial({color:0xd9dcda,roughness:0.94});
    var sneaker = new THREE.MeshStandardMaterial({color:0xf6f5ef,roughness:0.8});
    var eye = new THREE.MeshStandardMaterial({color:0x332921,roughness:0.6});
    var lip = new THREE.MeshStandardMaterial({color:0x9f6d56,roughness:0.9});
    function add(geometry,material,x,y,z,parent){
      var mesh = new THREE.Mesh(geometry,material);
      mesh.position.set(x||0,y||0,z||0);
      mesh.castShadow = mesh.receiveShadow = true;
      (parent||group).add(mesh);
      return mesh;
    }
    function oval(material,x,y,z,rx,ry,rz,parent){
      var mesh=add(new THREE.SphereGeometry(1,24,16),material,x,y,z,parent);
      mesh.scale.set(rx,ry,rz); return mesh;
    }
    // Elliptical garment sections retain a tailored silhouette from every angle.
    function garment(rings,material,x,z){
      var positions=[],indices=[],segments=32;
      rings.forEach(function(r){
        for(var i=0;i<=segments;i++){
          var angle=i/segments*Math.PI*2;
          positions.push(x+Math.cos(angle)*r[1],r[0],z+Math.sin(angle)*r[2]);
        }
      });
      for(var j=0;j<rings.length-1;j++)for(var i=0;i<segments;i++){
        var a=j*(segments+1)+i,b=a+segments+1;
        indices.push(a,b,a+1,b,b+1,a+1);
      }
      // Cap both ends, including trouser cuffs and shirt hem.
      [0,rings.length-1].forEach(function(j){
        var center=positions.length/3;
        positions.push(x,rings[j][0],z);
        for(var i=0;i<segments;i++){
          var a=j*(segments+1)+i;
          if(j===0)indices.push(center,a,a+1);else indices.push(center,a+1,a);
        }
      });
      var geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
      geo.setIndex(indices);geo.computeVertexNormals();
      return add(geo,material);
    }
    function link(material,a,b,r1,r2){
      var start=new THREE.Vector3().fromArray(a),end=new THREE.Vector3().fromArray(b);
      var delta=end.clone().sub(start);
      var mesh=add(new THREE.CylinderGeometry(r2,r1,delta.length(),24),material);
      mesh.position.copy(start.add(end).multiplyScalar(.5));
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
      return mesh;
    }
    function patch(points,material){
      var geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(points.flat(),3));
      geo.setIndex([0,1,2,0,2,3]);geo.computeVertexNormals();
      var mesh=add(geo,material);mesh.material.side=THREE.DoubleSide;return mesh;
    }
    // Straight, gently tapered slacks, with a narrow pressed crease.
    [-1,1].forEach(function(side){
      var x=side*.094,z=side===1?-.018:.025;
      garment([[.105,.052,.063],[.16,.054,.061],[.43,.061,.065],
        [.55,.067,.073],[.78,.078,.086],[.93,.084,.089]],trousers,x,z);
      link(seam,[x,.21,z+.061],[x,.76,z+.086],.0018,.0018);
      garment([[.107,.053,.064],[.123,.054,.064]],seam,x,z);
      // Low-top sneakers: layered sole, rounded toe, heel and tongue.
      oval(rubber,x,.027,z+.045,.064,.026,.141);
      oval(sneaker,x,.06,z+.049,.06,.038,.133);
      oval(sneaker,x,.089,z-.009,.053,.047,.074);
      oval(shirtDetail,x,.094,z+.037,.035,.015,.067);
      for(var lace=0;lace<4;lace++){
        var lz=z+.021+lace*.017;
        link(sneaker,[x-.027,.109-lace*.004,lz],[x+.027,.109-lace*.004,lz+.006],.0027,.0027);
      }
      link(rubber,[x+side*.057,.056,z-.009],[x+side*.057,.051,z+.077],.003,.003);
    });
    garment([[.84,.157,.089],[.94,.164,.098],[1.005,.151,.094]],trousers,0,0);
    // Relaxed button-up shirt, slightly untucked at the hips.
    garment([[.94,.163,.101],[.963,.17,.105],[1.05,.161,.102],
      [1.18,.167,.109],[1.32,.184,.112],[1.399,.194,.093],
      [1.435,.158,.075],[1.46,.063,.056]],shirt,0,0);
    link(shirtDetail,[0,.965,.106],[0,1.389,.099],.004,.004);
    for(var button=0;button<6;button++)oval(shirtDetail,.007,1.02+button*.064,.109,.004,.004,.0025);
    // Chest pocket, collar points and back yoke.
    patch([[.065,1.285,.108],[.125,1.285,.096],[.123,1.211,.103],[.068,1.211,.111]],shirt);
    link(shirtDetail,[.065,1.285,.109],[.125,1.285,.098],.0015,.0015);
    patch([[-.059,1.46,.04],[-.007,1.427,.065],[-.052,1.375,.104],[-.098,1.421,.073]],shirt);
    patch([[.007,1.427,.065],[.059,1.46,.04],[.098,1.421,.073],[.052,1.375,.104]],shirt);
    link(shirtDetail,[-.14,1.35,-.101],[.14,1.35,-.101],.0015,.0015);
    // Sleeves end in visible rolled cuffs; hands hang in a relaxed pose.
    [-1,1].forEach(function(side){
      var shoulder=[side*.174,1.373,0],elbow=[side*.232,1.132,.008];
      var wrist=[side*(side===1?.224:.248),.944,.034];
      oval(shirt,shoulder[0],shoulder[1]+.006,0,.065,.056,.075);
      link(shirt,shoulder,elbow,.07,.054);
      link(shirtDetail,[side*.228,1.157,.007],[side*.236,1.116,.01],.057,.057);
      link(skin,[side*.234,1.125,.009],wrist,.044,.029);
      oval(skin,wrist[0],.904,.043,.032,.063,.023);
      oval(skin,wrist[0]-side*.027,.926,.058,.014,.029,.015);
      for(var finger=0;finger<4;finger++){
        oval(skin,wrist[0]+(finger-1.5)*.012,.867+(finger===0||finger===3?.008:0),.047,.007,.022,.01);
      }
    });
    // Neck, jaw and face are separate volumes, not a billboard.
    link(skin,[0,1.415,0],[0,1.529,0],.048,.049);
    oval(skin,0,1.614,0,.083,.119,.081);
    oval(skin,0,1.598,.073,.013,.027,.018);
    oval(skin,0,1.583,.084,.016,.009,.012);
    [-1,1].forEach(function(side){
      oval(skin,side*.081,1.605,-.001,.016,.031,.017);
      oval(shirt,side*.032,1.628,.072,.015,.006,.005);
      oval(eye,side*.032,1.628,.077,.005,.005,.0025);
      link(hair,[side*.018,1.646,.071],[side*.048,1.644,.065],.003,.0035);
    });
    link(lip,[-.019,1.563,.072],[.019,1.563,.072],.002,.002);
    // Short textured hair with a swept fringe and close-cut sides.
    var cap=add(new THREE.SphereGeometry(1,32,20,0,Math.PI*2,0,Math.PI*.52),hair,0,1.644,-.009);
    cap.scale.set(.089,.103,.089);
    oval(hair,0,1.648,-.064,.08,.079,.033);
    [-1,1].forEach(function(side){oval(hair,side*.077,1.651,-.007,.013,.048,.055);});
    for(var lock=0;lock<5;lock++){
      var tuft=oval(hair,-.05+lock*.023,1.714+Math.sin(lock/4*Math.PI)*.014,.029,.029,.027,.057);
      tuft.rotation.z=-.3;tuft.rotation.x=.2;
    }
    // Normalize to the displayed reference height; keep soles on the ground.
    var bounds=new THREE.Box3().setFromObject(group);
    var size=bounds.getSize(new THREE.Vector3());
    var scale=height/size.y/unit;
    group.children.forEach(function(child){child.position.y-=bounds.min.y;});
    group.scale.setScalar(scale);
    group.rotation.y=-.22;
    var root=new THREE.Group();root.add(group);
    return root;
  };
})();
