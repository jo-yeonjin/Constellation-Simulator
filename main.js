const canvas = document.getElementById("glCanvas");

// WebGL을 사용할 수 있도록 컨텍스트 생성
const gl = canvas.getContext("webgl");

if(!gl){
    alert("WebGL을 지원하지 않는 브라우저입니다.")
}


// vertex Shader
const vertexShaderSource = `
    // 3D 좌표
    attribute vec3 a_position;

    // 별의 크기와 밝기
    attribute float a_size;
    attribute float a_brightness;

    // 회전 각도
    uniform float u_rotationX;
    uniform float u_rotationY;

    varying float v_brightness;
    uniform vec3 u_color;
    varying vec3 v_color;

    uniform float u_aspect;

    void main(){
        // X축 회전 계산
        float cosX = cos(u_rotationX);
        float sinX = sin(u_rotationX);

        float y1 = a_position.y * cosX - a_position.z * sinX;
        float z1 = a_position.y * sinX + a_position.z * cosX;

        // Y축 회전 계산
        float cosY = cos(u_rotationY);
        float sinY = sin(u_rotationY);

        float x2 = a_position.x * cosY + z1 * sinY;
        float z2 = -a_position.x * sinY + z1 * cosY;

        // 회전된 3D 좌표
        vec3 rotatedPosition = vec3(x2, y1, z2);

        // 원근감 적용
        float distance = 2.5;
        float perspective = distance / (distance - z2);

        gl_Position = vec4(
            x2 * perspective * 0.65 * u_aspect,
            y1 * perspective * 0.65,
            -z2 / distance,
            1.0
        );

        // 별의 크기 설정
        gl_PointSize = a_size;

        // 밝기와 색상 전달
        v_brightness = a_brightness;
        v_color = u_color;
    }
`;

// fragment Shader
const fragmentShaderSource = `
    precision mediump float;

    varying float v_brightness;
    varying vec3 v_color;

    // 투명도 값을 전달받는 변수
    uniform float u_alpha;

    void main(){
        gl_FragColor = vec4(
            v_color * v_brightness,
            u_alpha
        );
    }
`;

// 셰이더 생성 및 컴파일 함수
function createShader(gl, type, source){
    const shader = gl.createShader(type);

    gl.shaderSource(shader, source);
    gl.compileShader(shader);

    if(!gl.getShaderParameter(shader, gl.COMPILE_STATUS)){
        console.error(gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        return null;
    }
    return shader;
}

// vertex Shader 생성
const vertexShader = createShader(
    gl, gl.VERTEX_SHADER, vertexShaderSource
);

// fragment shader 생성
const fragmentShader = createShader(
    gl, gl.FRAGMENT_SHADER, fragmentShaderSource
);

// 프로그램 생성
const program = gl.createProgram();

// 셰이더 연결
gl.attachShader(program, vertexShader);
gl.attachShader(program, fragmentShader);

// 셰이더 프로그램 연결
gl.linkProgram(program);

if(!gl.getProgramParameter(program, gl.LINK_STATUS)){
    console.error("프로그램 연결 실패:");
    console.error(gl.getProgramInfoLog(program));
}
else{
    gl.useProgram(program);
}

// 깊이 테스트 활성화
gl.enable(gl.DEPTH_TEST);
gl.depthFunc(gl.LESS);

// 투명도 혼합 활성화
gl.enable(gl.BLEND);
gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);


const aspectLocation = gl.getUniformLocation(program, "u_aspect");

// 현재 관측 모드 (기본값: 3D)
let currentMode = "3d";
// 별의 위치 데이터

const starPosition = new Float32Array([
    0.0, 0.0, // 첫 번째 별
    -0.5, 0.5, // 두 번째 별
    0.5,0.5, // 세 번째 별
    -0.5, -0.5, // 네 번째 별
    0.5, -0.5 // 다섯 번째 별
]);

const starSize = new Float32Array([
    25.0, // 첫 번째 별
    10.0, // 두 번째 별
    18.0, // 세 번째 별
    8.0, // 네 번째 별
    15.0 // 다섯 번째 별
])

const starBrightness = new Float32Array([
    1.0, // 첫 번째 별
    0.4, // 두 번째 별
    0.7, // 세 번째 별
    0.2, // 네 번째 별
    0.8 // 다섯 번쨰 별

]);

// 천구의 가로·세로 회전 각도
let rotationY = 0;
let rotationX = 0;

// 마우스 드래그 상태
let isDragging = false;
let previousMouseX = 0;
let previousMouseY = 0;

// 2D 별자리 전용 버퍼
let constellation2DPositionBuffer;
let constellation2DSizeBuffer;
let constellation2DBrightnessBuffer;
let constellation2DLinePositionBuffer;

let constellationLinePositions2DCount = 0;

// 랜덤 별 버퍼
let randomPositionBuffer;
let randomSizeBuffer;
let randomBrightnessBuffer;

// 랜덤 별 속성 위치
let randomPositionLocation;
let randomSizeLocation;
let randomBrightnessLocation;

let sphereLinePositionBuffer;

// 별자리 렌더링 데이터
let constellationData = {};

let constellationPositions = new Float32Array(0);
let constellationSizes = new Float32Array(0);
let constellationBrightness = new Float32Array(0);
let constellationLinePositions = new Float32Array(0);

// 천구 선 데이터
let sphereLinePositions = new Float32Array(0);

// 별자리 정보 툴팁 요소
const tooltip = document.getElementById("tooltip");
const tooltipName = document.getElementById("tooltip-name");
const tooltipConstellation = document.getElementById("tooltip-constellation");
const tooltipSeason = document.getElementById("tooltip-season");
const tooltipInfo = document.getElementById("tooltip-info");

// 가로·세로 회전 uniform 위치 가져오기
const rotationXLocation = gl.getUniformLocation(program, "u_rotationX");
const rotationYLocation = gl.getUniformLocation(program, "u_rotationY");

// 버퍼 생성
const positionBuffer = gl.createBuffer();

// 버퍼를 ARRAY_BUFFER에 연결
gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);

// 별의 위치 데이터 전달
gl.bufferData(
    gl.ARRAY_BUFFER, starPosition, gl.STATIC_DRAW
);

// a_position 위치 찾기
const positionLocation = gl.getAttribLocation(
    program, "a_position"
);

// 속성 활성화
gl.enableVertexAttribArray(positionLocation);

// 버퍼의 데이터 구조 설정
gl.vertexAttribPointer(
    positionLocation, 3, gl.FLOAT, false, 0, 0
);

// 별 크기를 저장할 버퍼 생성
const sizeBuffer = gl.createBuffer();

// 크기 버퍼를 현재 ARRAY_BUFFER로 지정
gl.bindBuffer(gl.ARRAY_BUFFER, sizeBuffer);

// 별 크기 데이터를 GPU에 전달
gl.bufferData(gl.ARRAY_BUFFER, starSize, gl.STATIC_DRAW);

// 셰이더의 색상 uniform 위치 가져오기
const colorLocation = gl.getUniformLocation(program, "u_color");

// 투명도 uniform 위치 찾기
const alphaLocation = gl.getUniformLocation(program, "u_alpha");

// 기본 투명도는 1.0으로 설정
gl.uniform1f(alphaLocation, 1.0);

// a_size 위치 찾기
const sizeLocation = gl.getAttribLocation(program, "a_size");

// 속성 활성화
gl.enableVertexAttribArray(sizeLocation);

// 크기 데이터를 읽는 방법 지정
gl.vertexAttribPointer(sizeLocation, 1, gl.FLOAT, false, 0, 0);

// 별 밝기를 저장할 버퍼 생성
const brightnessBuffer = gl.createBuffer();

// 밝기 버퍼를 현재 ARRAY_BUFFER로 지정
gl.bindBuffer(gl.ARRAY_BUFFER, brightnessBuffer);

// 별 밝기 데이터를 GPU에 전달
gl.bufferData(gl.ARRAY_BUFFER, starBrightness, gl.STATIC_DRAW);

// a_brightness 위치 찾기
const brightnessLocation = gl.getAttribLocation(program, "a_brightness");

// 속성 활성화
gl.enableVertexAttribArray(brightnessLocation);

// 크기 데이터를 읽는 방법 지정
gl.vertexAttribPointer(brightnessLocation, 1, gl.FLOAT, false, 0, 0);

// Canvas 크기를 브라우저 화면에 맞춤
function resizeCanvas(){
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    // WebGL이 그릴 화면 영역 설정
    gl.viewport(0, 0, canvas.width, canvas.height);

    drawScene();
}


// 별자리 데이터를 WebGL 버퍼에 저장
function updateConstellationBuffers() {

    // 3D 별자리 데이터를 저장할 배열
    const positions = [];
    const sizes = [];
    const brightness = [];
    const linePositions = [];

    // 2D 별자리 데이터를 저장할 배열
    const positions2D = [];
    const sizes2D = [];
    const brightness2D = [];
    const linePositions2D = [];

    // 모든 별자리 데이터 처리
    for (const [name, constellation] of Object.entries(constellationData)) {

        // 별의 위치, 크기, 밝기 저장
        for (const star of constellation.stars) {

            // 3D 좌표 저장
            positions.push(star.x, star.y, star.z);

            // 겉보기 등급에 따른 별 크기와 밝기 계산
            const magnitude = Number(star.magnitude ?? 4);
            const starSize = Math.max(3, 9 - magnitude * 1.3);

            const starBrightness = Math.max(
                0.3,
                Math.min(1.0, 1.2 - magnitude * 0.15)
            );

            sizes.push(starSize);
            brightness.push(starBrightness);

            // 2D 좌표 계산 및 저장
            const position2D = convertTo2D(star.ra, star.dec);

            positions2D.push(position2D.x, position2D.y, 0);
            sizes2D.push(starSize);
            brightness2D.push(starBrightness);
        }

        // 별자리 연결선 처리
        for (const line of constellation.lines) {

            // 인접한 별끼리 연결
            for (let j = 0; j < line.length - 1; j++) {

                const star1 = line[j];
                const star2 = line[j + 1];

                if (!star1 || !star2) continue;

                // 2D 연결선 좌표 저장
                const position1 = convertTo2D(star1.ra, star1.dec);
                const position2 = convertTo2D(star2.ra, star2.dec);

                linePositions2D.push(
                    position1.x, position1.y, 0,
                    position2.x, position2.y, 0
                );

                // 3D 연결선을 천구 표면에 맞춰 생성
                const segments = 20;

                for (let i = 0; i < segments; i++) {

                    const t1 = i / segments;
                    const t2 = (i + 1) / segments;

                    const x1 = star1.x * (1 - t1) + star2.x * t1;
                    const y1 = star1.y * (1 - t1) + star2.y * t1;
                    const z1 = star1.z * (1 - t1) + star2.z * t1;

                    const x2 = star1.x * (1 - t2) + star2.x * t2;
                    const y2 = star1.y * (1 - t2) + star2.y * t2;
                    const z2 = star1.z * (1 - t2) + star2.z * t2;

                    const length1 = Math.sqrt(x1*x1 + y1*y1 + z1*z1);
                    const length2 = Math.sqrt(x2*x2 + y2*y2 + z2*z2);

                    const radius = 1.003;

                    linePositions.push(
                        x1 / length1 * radius,
                        y1 / length1 * radius,
                        z1 / length1 * radius,

                        x2 / length2 * radius,
                        y2 / length2 * radius,
                        z2 / length2 * radius
                    );
                }
            }
        }

        console.log(`${name} 별자리 데이터 추가 완료`);
    }

    // 3D 배열을 Float32Array로 변환
    constellationPositions = new Float32Array(positions);
    constellationSizes = new Float32Array(sizes);
    constellationBrightness = new Float32Array(brightness);
    constellationLinePositions = new Float32Array(linePositions);

    // 3D 버퍼 갱신
    gl.bindBuffer(gl.ARRAY_BUFFER, constellationPositionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, constellationPositions, gl.STATIC_DRAW);

    gl.bindBuffer(gl.ARRAY_BUFFER, constellationSizeBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, constellationSizes, gl.STATIC_DRAW);

    gl.bindBuffer(gl.ARRAY_BUFFER, constellationBrightnessBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, constellationBrightness, gl.STATIC_DRAW);

    gl.bindBuffer(gl.ARRAY_BUFFER, constellationLinePositionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, constellationLinePositions, gl.STATIC_DRAW);

    // 2D 버퍼 생성
    if (!constellation2DPositionBuffer) {
        constellation2DPositionBuffer = gl.createBuffer();
        constellation2DSizeBuffer = gl.createBuffer();
        constellation2DBrightnessBuffer = gl.createBuffer();
        constellation2DLinePositionBuffer = gl.createBuffer();
    }

    // 2D 버퍼 갱신
    gl.bindBuffer(gl.ARRAY_BUFFER, constellation2DPositionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions2D), gl.STATIC_DRAW);

    gl.bindBuffer(gl.ARRAY_BUFFER, constellation2DSizeBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(sizes2D), gl.STATIC_DRAW);

    gl.bindBuffer(gl.ARRAY_BUFFER, constellation2DBrightnessBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(brightness2D), gl.STATIC_DRAW);

    gl.bindBuffer(gl.ARRAY_BUFFER, constellation2DLinePositionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(linePositions2D), gl.STATIC_DRAW);

    // 2D 연결선 정점 개수 저장
    constellationLinePositions2DCount = linePositions2D.length / 3;

    // 데이터 개수 확인
    console.log("전체 별자리 데이터 처리 완료");
    console.log("별자리 별 개수:", constellationSizes.length);
    console.log("3D 연결선 개수:", constellationLinePositions.length / 6);
    console.log("2D 연결선 정점 개수:", constellationLinePositions2DCount);
}


; // 화면 그리기
function drawScene(){

   // 거의 검정에 가까운 깊은 밤하늘
    gl.clearColor(0.001, 0.002, 0.009, 1.0);

    // 색상 버퍼와 깊이 버퍼 초기화
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // 캔버스 비율 전달
    gl.uniform1f(aspectLocation, canvas.height / canvas.width);

    // 천구의 회전값 전달
    gl.uniform1f(rotationXLocation, rotationX);
    gl.uniform1f(rotationYLocation, rotationY);

    // 구 표면을 보이지 않게 그려 깊이 정보만 저장
    gl.colorMask(false, false, false, false);

    // 구 표면의 깊이값을 조금 뒤로 밀어 선이 겹치는 현상 방지
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.0, 1.0);

    gl.bindBuffer(gl.ARRAY_BUFFER, sphereSurfaceBuffer);
    gl.vertexAttribPointer(
    constellationPositionLocation, 3, gl.FLOAT, false, 0, 0
    );
    gl.enableVertexAttribArray(constellationPositionLocation);

    gl.drawArrays(
    gl.TRIANGLES, 0, sphereSurfacePositions.length / 3
    );

    // 깊이 보정 해제
    gl.disable(gl.POLYGON_OFFSET_FILL);

    // 이후 그리는 요소는 정상적으로 색상 출력
    gl.colorMask(true, true, true, true);

    // 천구 표면을 반투명한 푸른색으로 표시
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(false);

    // 천구 표면을 아주 어두운 남색으로 표시
    gl.uniform3f(colorLocation, 0.008, 0.018, 0.045);
    gl.uniform1f(alphaLocation, 0.45);

    // 천구 표면 버퍼 연결
    gl.bindBuffer(gl.ARRAY_BUFFER, sphereSurfaceBuffer);

    gl.vertexAttribPointer(
        constellationPositionLocation,
        3,
        gl.FLOAT,
        false,
        0,
        0
    );

    gl.enableVertexAttribArray(constellationPositionLocation);

    // 밝기 속성은 1.0으로 고정
    gl.disableVertexAttribArray(constellationBrightnessLocation);
    gl.vertexAttrib1f(constellationBrightnessLocation, 1.0);

    // 천구 표면 그리기
    gl.drawArrays(
    gl.TRIANGLES,
    0,
    sphereSurfacePositions.length / 3
    );

    // 깊이 설정 복구
    gl.depthMask(true);
    gl.depthFunc(gl.LESS);

    // 이후 그려지는 별과 선은 불투명하게 표시
    gl.uniform1f(alphaLocation, 1.0);
    gl.enableVertexAttribArray(constellationBrightnessLocation);

    // 랜덤 배경 별 그리기
    gl.uniform3f(colorLocation, 1.0, 1.0, 1.0);

    // 캔버스 비율에 맞춰 가로 방향 보정
    gl.uniform1f(aspectLocation, canvas.height / canvas.width);

    // 천구의 가로·세로 회전값 전달
    gl.uniform1f(rotationXLocation, rotationX);
    gl.uniform1f(rotationYLocation, rotationY);

    gl.bindBuffer(gl.ARRAY_BUFFER, randomPositionBuffer);
    gl.vertexAttribPointer(randomPositionLocation, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, randomSizeBuffer);
    gl.vertexAttribPointer(randomSizeLocation, 1, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, randomBrightnessBuffer);
    gl.vertexAttribPointer(randomBrightnessLocation, 1, gl.FLOAT, false, 0, 0);

    gl.drawArrays(gl.POINTS, 0, randomStars.length);

    // 천구의 위도·경도선을어두운 청회색으로 표시
    gl.uniform3f(colorLocation, 0.26, 0.38, 0.52);

    // 천구 회전값 전달
    gl.uniform1f(rotationXLocation, rotationX);
    gl.uniform1f(rotationYLocation, rotationY);

    // 천구 선 좌표 전달
    gl.bindBuffer(gl.ARRAY_BUFFER, sphereLinePositionBuffer);
    gl.vertexAttribPointer(
        constellationPositionLocation, 3, gl.FLOAT, false, 0, 0
    );

    // 천구 선은 일정한 밝기로 표시
    gl.disableVertexAttribArray(constellationBrightnessLocation);
    gl.vertexAttrib1f(constellationBrightnessLocation, 1.0);

    // 천구 위도·경도선 그리기
    gl.drawArrays(
        gl.LINES, 0, sphereLinePositions.length / 3
    );

    // 별자리 밝기 속성 다시 활성화
    gl.enableVertexAttribArray(constellationBrightnessLocation);
    // 별자리 연결선을 은백색으로 표시
    gl.uniform3f(colorLocation, 0.82, 0.86, 0.92);

    // 천구의 가로·세로 회전값 전달
    gl.uniform1f(rotationXLocation, rotationX);
    gl.uniform1f(rotationYLocation, rotationY);

    // 별자리 연결선 좌표 전달
    gl.bindBuffer(gl.ARRAY_BUFFER, constellationLinePositionBuffer);
    gl.vertexAttribPointer(
        constellationPositionLocation, 3, gl.FLOAT, false, 0, 0
    );
    gl.enableVertexAttribArray(constellationPositionLocation);

    // 연결선을 일정한 밝기로 표시
    gl.disableVertexAttribArray(constellationBrightnessLocation);
    gl.vertexAttrib1f(constellationBrightnessLocation, 1.0);

    gl.drawArrays(
        gl.LINES, 0, constellationLinePositions.length / 3
    );


    // 별자리 별 그리기
    gl.uniform3f(colorLocation, 1.0, 1.0, 1.0);

    // 별자리 별 좌표 전달
    gl.bindBuffer(gl.ARRAY_BUFFER, constellationPositionBuffer);
    gl.vertexAttribPointer(
        constellationPositionLocation, 3, gl.FLOAT, false, 0, 0
    );

    // 별 크기 전달
    gl.bindBuffer(gl.ARRAY_BUFFER, constellationSizeBuffer);
    gl.vertexAttribPointer(
        constellationSizeLocation, 1, gl.FLOAT, false, 0, 0
    );

    // 별 밝기 전달
    gl.bindBuffer(gl.ARRAY_BUFFER, constellationBrightnessBuffer);
    gl.vertexAttribPointer(
        constellationBrightnessLocation, 1, gl.FLOAT, false, 0, 0
    );
    gl.enableVertexAttribArray(constellationBrightnessLocation);

    gl.drawArrays(
        gl.POINTS, 0, constellationSizes.length
    );
}



// 적경과 적위를 2D 별자리 지도 좌표로 변환
function convertTo2D(ra, dec) {

    // 적경 40도를 지도의 시작 기준으로 설정
    // 0도 부근을 지나는 별자리의 분리를 방지
    const referenceRA = 40;

    // 적경 좌표를 0~360도 범위로 보정
    const adjustedRA = (ra - referenceRA + 360) % 360;

    // 적경과 적위를 화면 좌표로 변환
    const x = (adjustedRA / 360) * 2 - 1;
    const y = dec / 90;

    return {
        x: x,
        y: y
    };
 }

 // 3D 화면에서 마우스와 가장 가까운 별 찾기
function findStarAt3D(mouseX, mouseY) {

    const rect = canvas.getBoundingClientRect();

    // 마우스 위치를 캔버스 내부 좌표로 변환
    const x = mouseX - rect.left;
    const y = mouseY - rect.top;

    let closestStar = null;
    let closestConstellation = null;
    let minDistance = 12;

    // 모든 별자리 탐색
    for (const [name, constellation] of Object.entries(constellationData)) {

        for (const star of constellation.stars) {

            // 셰이더와 동일하게 X축 회전 적용
            const cosX = Math.cos(rotationX);
            const sinX = Math.sin(rotationX);

            const y1 = star.y * cosX - star.z * sinX;
            const z1 = star.y * sinX + star.z * cosX;

            // 셰이더와 동일하게 Y축 회전 적용
            const cosY = Math.cos(rotationY);
            const sinY = Math.sin(rotationY);

            const x2 = star.x * cosY + z1 * sinY;
            const z2 = -star.x * sinY + z1 * cosY;

            // 천구 뒤쪽에 있는 별은 제외
            if (z2 < 0) continue;

            // 셰이더의 원근 투영 계산
            const perspective = 2.5 / (2.5 - z2);
            const aspect = canvas.height / canvas.width;

            const screenX = x2 * perspective * 0.65 * aspect;
            const screenY = y1 * perspective * 0.65;

            // WebGL 좌표를 화면 좌표로 변환
            const pixelX = (screenX + 1) * rect.width / 2;
            const pixelY = (1 - screenY) * rect.height / 2;

            // 마우스와 별 사이의 거리 계산
            const distance = Math.hypot(
                x - pixelX,
                y - pixelY
            );

            // 가장 가까운 별 저장
            if (distance < minDistance) {
                minDistance = distance;
                closestStar = star;
                closestConstellation = {
                    name: name,
                    season: constellation.season
                };
            }
        }
    }

    return closestStar
        ? { star: closestStar, constellation: closestConstellation }
        : null;
}

 // 별 정보 툴팁 표시
function showStarTooltip(star, constellationName, season, mouseX, mouseY) {

    tooltipName.textContent = star.name || "이름 없는 별";

    tooltipConstellation.textContent =
        `별자리: ${constellationName}`;

    tooltipSeason.textContent =
        `계절: ${season}`;

    tooltipInfo.textContent =
        `적경: ${star.ra.toFixed(2)}° / 적위: ${star.dec.toFixed(2)}° / 등급: ${star.magnitude}`;

    tooltip.style.left = `${mouseX + 15}px`;
    tooltip.style.top = `${mouseY + 15}px`;

    tooltip.style.display = "block";
}

// 툴팁 숨기기
function hideTooltip() {
    tooltip.style.display = "none";
}


// 마우스를 누르면 드래그 시작
canvas.addEventListener("mousedown", (event) => {
    if (currentMode !== "3d") return;

    isDragging = true;
    previousMouseX = event.clientX;
    previousMouseY = event.clientY;
});

// 마우스를 움직이면 천구 회전
canvas.addEventListener("mousemove", (event) => {

    if (!isDragging || currentMode !== "3d") return;

    console.log("드래그 중", currentMode);

    const deltaX = event.clientX - previousMouseX;
    const deltaY = event.clientY - previousMouseY;

    rotationY += deltaX * 0.005;
    rotationX += deltaY * 0.005;

    previousMouseX = event.clientX;
    previousMouseY = event.clientY;

    drawScene();
});

// 마우스를 놓으면 드래그 종료
canvas.addEventListener("mouseup", () => {
    isDragging = false;
});

// 캔버스 밖으로 나가면 드래그 종료 및 툴팁 숨기기
canvas.addEventListener("mouseleave", () => {
    isDragging = false;
    hideTooltip();
});

// 마우스를 움직이면 별 정보 확인
canvas.addEventListener("mousemove", (event) => {

    let result = null;

    // 현재 모드에 따라 별 탐색
    if (currentMode === "3d") {
        result = findStarAt3D(event.clientX, event.clientY);
    } else {
        result = findStarAt2D(event.clientX, event.clientY);
    }

    // 별을 찾으면 정보 표시
    if (result) {
        showStarTooltip(
            result.star,
            result.constellation.name,
            result.constellation.season,
            event.pageX,
            event.pageY
        );
    } else {
        hideTooltip();
    }
});


// 2D 화면에서 마우스와 가장 가까운 별 찾기
function findStarAt2D(mouseX, mouseY) {

    const rect = canvas.getBoundingClientRect();

    const x = mouseX - rect.left;
    const y = mouseY - rect.top;

    let closestStar = null;
    let closestConstellation = null;
    let minDistance = 12;

    for (const [name, constellation] of Object.entries(constellationData)) {

        for (const star of constellation.stars) {

            // 적경과 적위를 2D 화면 좌표로 변환
            const position = convertTo2D(star.ra, star.dec);

            const pixelX = (position.x + 1) * rect.width / 2;
            const pixelY = (1 - position.y) * rect.height / 2;

            const distance = Math.hypot(
                x - pixelX,
                y - pixelY
            );

            if (distance < minDistance) {
                minDistance = distance;
                closestStar = star;

                closestConstellation = {
                    name: name,
                    season: constellation.season
                };
            }
        }
    }

    return closestStar
        ? {
            star: closestStar,
            constellation: closestConstellation
        }
        : null;
}

function creatRandomStar(){

    // 구면 전체에 균일하게 분포하기 위한 랜덤 각도
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);

    // 3D 구면 좌표 계산
    const x = Math.sin(phi) * Math.cos(theta);
    const y = Math.cos(phi);
    const z = Math.sin(phi) * Math.sin(theta);

    // 별의 랜덤 크기 생성
    const size = Math.random() * 4 + 1;

    // 별의 랜덤 밝기 생성
    const brightness = Math.random() * 0.8 + 0.2;

    // 생성한 별의 데이터 반환
    return {
        x: x,
        y: y,
        z: z,
        size: size,
        brightness: brightness
    };
}
// 랜덤 별들을 저장할 배열
const randomStars = [];

// 랜덤 별 300개 생성
for(let i = 0; i < 300; i++){
    // 랜덤 별 생성
    
    const star = creatRandomStar();

    // 생성한 별을 배열에 추가
    randomStars.push(star);
}

const randomStarPositions = new Float32Array(randomStars.length * 3);
const randomStarSizes = new Float32Array(randomStars.length);
const randomStarBrightness = new Float32Array(randomStars.length);

// 랜덤 별 데이터를 Float32Array에 저장
for(let i = 0; i < randomStars.length; i++){

    // 3D 좌표 저장
    randomStarPositions[i * 3] = randomStars[i].x;
    randomStarPositions[i * 3 + 1] = randomStars[i].y;
    randomStarPositions[i * 3 + 2] = randomStars[i].z;

    // 별의 크기와 밝기 저장
    randomStarSizes[i] = randomStars[i].size;
    randomStarBrightness[i] = randomStars[i].brightness;
}



// 랜덤 별 위치 버퍼 생성
randomPositionBuffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, randomPositionBuffer);
gl.bufferData(gl.ARRAY_BUFFER, randomStarPositions, gl.STATIC_DRAW);

randomPositionLocation = gl.getAttribLocation(program, "a_position");
gl.enableVertexAttribArray(randomPositionLocation);
gl.vertexAttribPointer(randomPositionLocation, 3, gl.FLOAT, false, 0, 0);

// 랜덤 별 크기 버퍼 생성
randomSizeBuffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, randomSizeBuffer);
gl.bufferData(gl.ARRAY_BUFFER, randomStarSizes, gl.STATIC_DRAW);

randomSizeLocation = gl.getAttribLocation(program, "a_size");
gl.enableVertexAttribArray(randomSizeLocation);
gl.vertexAttribPointer(randomSizeLocation, 1, gl.FLOAT, false, 0, 0);

// 랜덤 별 밝기 버퍼 생성
randomBrightnessBuffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, randomBrightnessBuffer);
gl.bufferData(gl.ARRAY_BUFFER, randomStarBrightness, gl.STATIC_DRAW);

randomBrightnessLocation = gl.getAttribLocation(program, "a_brightness");
gl.enableVertexAttribArray(randomBrightnessLocation);
gl.vertexAttribPointer(randomBrightnessLocation, 1, gl.FLOAT, false, 0, 0);

// 별자리 위치 버퍼 생성
const constellationPositionBuffer = gl.createBuffer();
const constellationPositionLocation = gl.getAttribLocation(program, "a_position");

// 별자리 크기 버퍼 생성
const constellationSizeBuffer = gl.createBuffer();
const constellationSizeLocation = gl.getAttribLocation(program, "a_size");

// 별자리 밝기 버퍼 생성
const constellationBrightnessBuffer = gl.createBuffer();
const constellationBrightnessLocation = gl.getAttribLocation(program, "a_brightness");

// 별자리 선 위치 버퍼 생성
const constellationLinePositionBuffer = gl.createBuffer();

// 깊이 처리를 위한 구 표면 삼각형 생성
function createSphereSurface() {
    const positions = [];
    const latitudeCount = 32;
    const longitudeCount = 48;

    for (let i = 0; i < latitudeCount; i++) {
        const phi1 = Math.PI * i / latitudeCount;
        const phi2 = Math.PI * (i + 1) / latitudeCount;

        for (let j = 0; j < longitudeCount; j++) {
            const theta1 = 2 * Math.PI * j / longitudeCount;
            const theta2 = 2 * Math.PI * (j + 1) / longitudeCount;

            const p1 = [
                Math.sin(phi1) * Math.cos(theta1),
                Math.cos(phi1),
                Math.sin(phi1) * Math.sin(theta1)
            ];

            const p2 = [
                Math.sin(phi2) * Math.cos(theta1),
                Math.cos(phi2),
                Math.sin(phi2) * Math.sin(theta1)
            ];

            const p3 = [
                Math.sin(phi2) * Math.cos(theta2),
                Math.cos(phi2),
                Math.sin(phi2) * Math.sin(theta2)
            ];

            const p4 = [
                Math.sin(phi1) * Math.cos(theta2),
                Math.cos(phi1),
                Math.sin(phi1) * Math.sin(theta2)
            ];

            // 사각형을 두 개의 삼각형으로 분할
            positions.push(...p1, ...p2, ...p3);
            positions.push(...p1, ...p3, ...p4);
        }
    }

    return new Float32Array(positions);
}

// 천구의 위도·경도선 좌표 생성
function createSphereLines() {

    const positions = [];

    // 구의 크기보다 조금 크게 설정해 표면과 겹치는 현상 방지
    const radius = 1.003;

    // 원 하나를 구성하는 선분 개수
    const segments = 48;

    // 원형 선을 생성하는 함수
    function addCircle(drawPoint) {

        for (let i = 0; i < segments; i++) {

            const angle1 = (i / segments) * Math.PI * 2;
            const angle2 = ((i + 1) / segments) * Math.PI * 2;

            // 첫 번째 점
            const p1 = drawPoint(angle1);

            // 두 번째 점
            const p2 = drawPoint(angle2);

            // 두 점을 연결하는 선분 저장
            positions.push(
                p1[0], p1[1], p1[2],
                p2[0], p2[1], p2[2]
            );
        }
    }

    // 위도선 생성
    for (let latitude = -60; latitude <= 60; latitude += 30) {

        const lat = latitude * Math.PI / 180;

        addCircle((angle) => [
            radius * Math.cos(lat) * Math.cos(angle),
            radius * Math.sin(lat),
            radius * Math.cos(lat) * Math.sin(angle)
        ]);
    }

    // 경도선 생성
    for (let longitude = 0; longitude < 360; longitude += 30) {

        const lon = longitude * Math.PI / 180;

        addCircle((angle) => [
            radius * Math.cos(angle) * Math.cos(lon),
            radius * Math.sin(angle),
            radius * Math.cos(angle) * Math.sin(lon)
        ]);
    }

    return new Float32Array(positions);
}

// 구 표면 정점 데이터 생성
const sphereSurfacePositions = createSphereSurface();

// 구 표면 버퍼 생성
const sphereSurfaceBuffer = gl.createBuffer();
sphereLinePositionBuffer = gl.createBuffer();

// 구 표면 데이터 저장
gl.bindBuffer(gl.ARRAY_BUFFER, sphereSurfaceBuffer);
gl.bufferData(
    gl.ARRAY_BUFFER,
    sphereSurfacePositions,
    gl.STATIC_DRAW
);

// 천구 선 데이터 생성
sphereLinePositions = createSphereLines();

// 천구 선 버퍼에 데이터 저장
gl.bindBuffer(gl.ARRAY_BUFFER, sphereLinePositionBuffer);
gl.bufferData(
    gl.ARRAY_BUFFER,
    sphereLinePositions,
    gl.STATIC_DRAW
);

// 화면 크기가 변경될 때 Canvas 크기도 변경
window.addEventListener("resize", resizeCanvas);

// 2D 별자리 지도 그리기
function draw2DScene() {

    // 화면 초기화
    gl.clearColor(0.001, 0.002, 0.009, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // 2D에서는 깊이 검사와 천구 회전을 사용하지 않음
    gl.disable(gl.DEPTH_TEST);

    // 2D 화면 비율 설정
    gl.uniform1f(aspectLocation, 1.0);
    gl.uniform1f(rotationXLocation, 0.0);
    gl.uniform1f(rotationYLocation, 0.0);

    // 불투명하게 표시
    gl.uniform1f(alphaLocation, 1.0);

    // 랜덤 배경 별 그리기
    gl.uniform3f(colorLocation, 1.0, 1.0, 1.0);

    // 랜덤 별 위치 연결
    gl.bindBuffer(gl.ARRAY_BUFFER, randomPositionBuffer);
    gl.vertexAttribPointer(
    randomPositionLocation, 3, gl.FLOAT, false, 0, 0
    );
    gl.enableVertexAttribArray(randomPositionLocation);

    // 랜덤 별 크기 연결
    gl.bindBuffer(gl.ARRAY_BUFFER, randomSizeBuffer);
    gl.vertexAttribPointer(
    randomSizeLocation, 1, gl.FLOAT, false, 0, 0
    );
    gl.enableVertexAttribArray(randomSizeLocation);

    // 랜덤 별 밝기 연결
    gl.bindBuffer(gl.ARRAY_BUFFER, randomBrightnessBuffer);
    gl.vertexAttribPointer(
    randomBrightnessLocation, 1, gl.FLOAT, false, 0, 0
    );
    gl.enableVertexAttribArray(randomBrightnessLocation);

    // 랜덤 별 표시
    gl.drawArrays(gl.POINTS, 0, randomStars.length);

    // 별자리 연결선을 은백색으로 표시
    gl.uniform3f(colorLocation, 0.82, 0.86, 0.92);
    gl.bindBuffer(gl.ARRAY_BUFFER, constellation2DLinePositionBuffer);

    gl.vertexAttribPointer(
        constellationPositionLocation,
        3,
        gl.FLOAT,
        false,
        0,
        0
    );

    gl.enableVertexAttribArray(constellationPositionLocation);

    // 연결선은 일정한 밝기로 표시
    gl.disableVertexAttribArray(constellationBrightnessLocation);
    gl.vertexAttrib1f(constellationBrightnessLocation, 1.0);

    gl.drawArrays(
        gl.LINES,
        0,
        constellation2DLinePositionBuffer
            ? constellationLinePositions2DCount
            : 0
    );

    // 별 그리기
    gl.uniform3f(colorLocation, 1.0, 1.0, 1.0);

    // 별 위치 연결
    gl.bindBuffer(gl.ARRAY_BUFFER, constellation2DPositionBuffer);
    gl.vertexAttribPointer(
        constellationPositionLocation,
        3,
        gl.FLOAT,
        false,
        0,
        0
    );

    // 별 크기 연결
    gl.bindBuffer(gl.ARRAY_BUFFER, constellation2DSizeBuffer);
    gl.vertexAttribPointer(
        constellationSizeLocation,
        1,
        gl.FLOAT,
        false,
        0,
        0
    );

    // 별 밝기 연결
    gl.bindBuffer(gl.ARRAY_BUFFER, constellation2DBrightnessBuffer);
    gl.vertexAttribPointer(
        constellationBrightnessLocation,
        1,
        gl.FLOAT,
        false,
        0,
        0
    );
    gl.enableVertexAttribArray(constellationSizeLocation);

    gl.enableVertexAttribArray(constellationBrightnessLocation);

    // 모든 별 표시
    gl.drawArrays(
        gl.POINTS,
        0,
        constellationSizes.length
    );

    // 이후 3D 모드를 사용할 수 있도록 깊이 검사 복구
    gl.enable(gl.DEPTH_TEST);
}



// 별과 별자리 데이터 불러오기
async function loadStarData(){
    try{
        const [starResponse, constellationResponse] = await Promise.all([
            fetch("./data/stars.json"),
            fetch("./data/constellations.json")
        ]);

        // 파일을 정상적으로 불러왔는지 확인
        if (!starResponse.ok || !constellationResponse.ok){
            throw new Error("별 데이터 파일을 불러오는데 실패했습니다.");
        }

        // JSON 데이터를 JavaScript 객체로 변환
        const stars = await starResponse.json();
        const constellations = await constellationResponse.json();

        
        // HIP 번호를 기준으로 별 데이터를 빠르게 찾을 수 있도록 Map 생성
        const starMap = new Map(
        stars.map(star => [Number(star.hip), star])
        );

        // 별자리별로 실제 별 데이터 연결
        for (const [name, constellation] of Object.entries(constellations)) {

        // 별자리 연결선에 포함된 HIP 번호 추출
        const hipIds = [...new Set(constellation.lines.flat())];

        // HIP 번호를 이용해 실제 별 정보 찾기
        const matchedStars = hipIds
            .map(hip => starMap.get(Number(hip)))
            .filter(star => star !== undefined);


    
        // 적경과 적위를 3D 좌표로 변환
        const stars3D = matchedStars.map(star => {

        // 각도를 라디안으로 변환
        const ra = star.ra * Math.PI / 180;
        const dec = star.dec * Math.PI / 180;

        // 구면 좌표를 3D 직교 좌표로 변환
        const x = Math.cos(dec) * Math.cos(ra);
        const y = Math.sin(dec);
        const z = Math.cos(dec) * Math.sin(ra);

        return {
            ...star,
            x: x,
            y: y,
            z: z
        };
    });

    // HIP 번호를 기준으로 3D 별 데이터를 찾을 수 있도록 Map 생성
    const stars3DMap = new Map(
        stars3D.map(star => [Number(star.hip), star])
    );

    // 별자리 데이터를 전역 변수에 저장
    constellationData[name] = {
        season: constellation.season,
        stars: stars3D,

        // 별자리 연결선에 해당하는 실제 별 정보 저장
        lines: constellation.lines.map(line =>
            line.map(hip => stars3DMap.get(Number(hip)))
        )
    };


    // 변환 결과 확인
    console.log(`${name} 3D 좌표:`, stars3D);

    // 연결 결과 확인
    console.log(
        `${name}: ${matchedStars.length} / ${hipIds.length}개 별 연결`,
        matchedStars
    );
    }

    // 모든 별자리 데이터 저장 완료
    console.log("렌더링용 별자리 데이터:", constellationData);

    // 별자리 데이터를 WebGL 버퍼에 저장
    updateConstellationBuffers();

    // 데이터 로드가 끝난 뒤 화면 크기 설정 및 출력
    resizeCanvas();

    } catch (error) {
        console.error("별 데이터 로드 중 오류 발생:", error);
    }

}


// 별 데이터 로드
loadStarData();

// 관측 모드 버튼 가져오기
const modeButtons = document.querySelectorAll(".mode-button");

// 모드 버튼 클릭 이벤트
modeButtons.forEach(button => {
    button.addEventListener("click", () => {
        currentMode = button.dataset.mode;

        modeButtons.forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        if (currentMode === "3d") {
            drawScene();
        } else {
            draw2DScene();
        }
    });
});