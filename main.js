const canvas = document.getElementById("glCanvas");

// WebGL을 사용할 수 있도록 컨텍스트 생성
const gl = canvas.getContext("webgl");

if(!gl){
    alert("WebGL을 지원하지 않는 브라우저입니다.")
}

// vertex Shader
const vertexShaderSource = `
    attribute vec2 a_position;
    attribute float a_size;
    attribute float a_brightness;

    varying float v_brightness;
    uniform vec3 u_color;
    varying vec3 v_color;

    void main(){
        gl_Position = vec4(a_position, 0.0, 1.0);
        gl_PointSize = a_size;
        v_brightness = a_brightness;
        v_color = u_color;
    }
`;

// fragment Shader
const fragmentShaderSource= `
    precision mediump float;

    varying float v_brightness;
    varying vec3 v_color;

    void main(){
        gl_FragColor = vec4(v_color * v_brightness, 1.0);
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
    positionLocation, 2, gl.FLOAT, false, 0, 0
);

// 별 크기를 저장할 버퍼 생성
const sizeBuffer = gl.createBuffer();

// 크기 버퍼를 현재 ARRAY_BUFFER로 지정
gl.bindBuffer(gl.ARRAY_BUFFER, sizeBuffer);

// 별 크기 데이터를 GPU에 전달
gl.bufferData(gl.ARRAY_BUFFER, starSize, gl.STATIC_DRAW);

// 셰이더의 색상 uniform 위치 가져오기
const colorLocation = gl.getUniformLocation(program, "u_color");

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

// 화면 그리기
function drawScene(){
    // 배경색 설정
    gl.clearColor(0.02, 0.02, 0.08, 1.0);

    // 화면 초기화
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.uniform3f(colorLocation, 1.0, 1.0, 1.0);

    // 랜덤 배경 별 그리기
    gl.bindBuffer(gl.ARRAY_BUFFER, randomPositionBuffer);
    gl.vertexAttribPointer(randomPositionLocation, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, randomSizeBuffer);
    gl.vertexAttribPointer(randomSizeLocation, 1, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, randomBrightnessBuffer);
    gl.vertexAttribPointer(randomBrightnessLocation, 1, gl.FLOAT, false, 0, 0);

    gl.drawArrays(gl.POINTS, 0, randomStars.length);

    // 별자리 선 그리기
    gl.uniform3f(colorLocation, 0.3, 0.6, 1.0);

    gl.bindBuffer(gl.ARRAY_BUFFER, constellationLinePositionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, constellationLinePositions, gl.STATIC_DRAW);
    gl.vertexAttribPointer(constellationPositionLocation, 2, gl.FLOAT, false, 0, 0);

    gl.drawArrays(gl.LINES, 0, constellationLines.length);

    // 별자리 그리기
    gl.uniform3f(colorLocation, 1.0, 1.0, 1.0);

    gl.bindBuffer(gl.ARRAY_BUFFER, constellationPositionBuffer);
    gl.vertexAttribPointer(constellationPositionLocation, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, constellationSizeBuffer);
    gl.vertexAttribPointer(constellationSizeLocation, 1, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, constellationBrightnessBuffer);
    gl.vertexAttribPointer(constellationBrightnessLocation, 1, gl.FLOAT, false, 0, 0);

    gl.drawArrays(gl.POINTS, 0, constellationStars.length);

}

function creatRandomStar(){

    // 별의 랜덤 X, Y 좌표 생성
    const x = Math.random() * 2 - 1;
    const y = Math.random() * 2 - 1;

    // 별의 랜덤 크기 생성
    const size = Math.random() * 4 + 1;

    // 별의 랜덤 밝기 생성
    const brightness = Math.random() * 0.8 + 0.2;

    // 생성한 별의 데이터 반환
    return{
        x: x,
        y: y,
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

const randomStarPositions = new Float32Array(randomStars.length * 2);
const randomStarSizes = new Float32Array(randomStars.length);
const randomStarBrightness = new Float32Array(randomStars.length);

// 랜덤 별 데이터를 Float32Array에 저장
for(let i = 0; i < randomStars.length; i++){
    randomStarPositions[i * 2] = randomStars[i].x;
    randomStarPositions[i * 2 + 1] = randomStars[i].y;

    randomStarSizes[i] = randomStars[i].size;
    randomStarBrightness[i] = randomStars[i].brightness;
}

const constellationStars = [
    {x: -0.5, y: 0.3, size: 8, brightness: 1.0},
    {x: 0.0, y: 0.6, size: 6, brightness: 0.8},
    {x: 0.5, y: 0.2, size: 7, brightness: 0.9},
    {x: 0.2, y: -0.3, size: 5, brightness: 0.7},
];

const constellationLines = [
    0, 1,
    1, 2,
    2, 3
];

const constellationLinePositions = new Float32Array(constellationLines.length * 2);

for(let i = 0; i < constellationLines.length; i++){
    const starIndex = constellationLines[i];

    constellationLinePositions[i * 2] = constellationStars[starIndex].x;
    constellationLinePositions[i * 2 + 1] = constellationStars[starIndex].y;
}

const constellationPositions = new Float32Array(constellationStars.length * 2);
const constellationSizes = new Float32Array(constellationStars.length);
const constellationBrightness = new Float32Array(constellationStars.length);

// 별자리 데이터 변환
for(let i = 0; i < constellationStars.length; i++){
    constellationPositions[i * 2] = constellationStars[i].x;
    constellationPositions[i * 2 + 1] = constellationStars[i].y;
    constellationSizes[i] = constellationStars[i].size;
    constellationBrightness[i] = constellationStars[i].brightness;
}

// 랜덤 별 위치 버퍼 생성
const randomPositionBuffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, randomPositionBuffer);
gl.bufferData(gl.ARRAY_BUFFER, randomStarPositions, gl.STATIC_DRAW);

const randomPositionLocation = gl.getAttribLocation(program, "a_position");
gl.enableVertexAttribArray(randomPositionLocation);
gl.vertexAttribPointer(randomPositionLocation, 2, gl.FLOAT, false, 0, 0);

// 랜덤 별 크기 버퍼 생성
const randomSizeBuffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, randomSizeBuffer);
gl.bufferData(gl.ARRAY_BUFFER, randomStarSizes, gl.STATIC_DRAW);

const randomSizeLocation = gl.getAttribLocation(program, "a_size");
gl.enableVertexAttribArray(randomSizeLocation);
gl.vertexAttribPointer(randomSizeLocation, 1, gl.FLOAT, false, 0, 0);

// 랜덤 별 밝기 버퍼 생성
const randomBrightnessBuffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, randomBrightnessBuffer);
gl.bufferData(gl.ARRAY_BUFFER, randomStarBrightness, gl.STATIC_DRAW);

const randomBrightnessLocation = gl.getAttribLocation(program, "a_brightness");
gl.enableVertexAttribArray(randomBrightnessLocation);
gl.vertexAttribPointer(randomBrightnessLocation, 1, gl.FLOAT, false, 0, 0);

// 별자리 위치 버퍼 생성
const constellationPositionBuffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, constellationPositionBuffer);
gl.bufferData(gl.ARRAY_BUFFER, constellationPositions, gl.STATIC_DRAW);

const constellationPositionLocation = gl.getAttribLocation(program, "a_position");
gl.enableVertexAttribArray(constellationPositionLocation);
gl.vertexAttribPointer(constellationPositionLocation, 2, gl.FLOAT, false, 0, 0);

// 별자리 크기 버퍼 생성
const constellationSizeBuffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, constellationSizeBuffer);
gl.bufferData(gl.ARRAY_BUFFER, constellationSizes, gl.STATIC_DRAW);

const constellationSizeLocation = gl.getAttribLocation(program, "a_size");
gl.enableVertexAttribArray(constellationSizeLocation);
gl.vertexAttribPointer(constellationSizeLocation, 1, gl.FLOAT, false, 0, 0);

// 별자리 밝기 버퍼 생성
const constellationBrightnessBuffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, constellationBrightnessBuffer);
gl.bufferData(gl.ARRAY_BUFFER, constellationBrightness, gl.STATIC_DRAW);

const constellationBrightnessLocation = gl.getAttribLocation(program, "a_brightness");
gl.enableVertexAttribArray(constellationBrightnessLocation);
gl.vertexAttribPointer(constellationBrightnessLocation, 1, gl.FLOAT, false, 0, 0);

// 별자리 선 위치 버퍼 생성
const constellationLinePositionBuffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, constellationLinePositionBuffer);
gl.bufferData(gl.ARRAY_BUFFER, constellationLinePositions, gl.STATIC_DRAW);

// 화면 크기가 변경될 때 Canvas 크기도 변경
window.addEventListener("resize", resizeCanvas);

// 초기 화면 출력
resizeCanvas();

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

        // 데이터 확인
        console.log("별 데이터:", stars);
        console.log("별자리 데이터:", constellations);

    } catch (error){
        console.error("별 데이터 로드 중 오류 발생:", error);
    }
}

// 별 데이터 로드
loadStarData();
