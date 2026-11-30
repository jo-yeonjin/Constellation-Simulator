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

    void main(){
        gl_Position = vec4(a_position, 0.0, 1.0);
        gl_PointSize = a_size;
        v_brightness = a_brightness;
    }
`;

// fragment Shader
const fragmentShaderSource= `
    precision mediump float;

    varying float v_brightness;

    void main(){
        gl_FragColor = vec4(v_brightness, v_brightness, v_brightness, 1.0);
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

    // 별 그리기
    gl.drawArrays(gl.POINTS, 0, 5);
}

// 화면 크기가 변경될 때 Canvas 크기도 변경
window.addEventListener("resize", resizeCanvas);

// 초기 화면 출력
resizeCanvas();