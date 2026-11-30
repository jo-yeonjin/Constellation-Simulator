const canvas = document.getElementById("glCanvas");

// WebGL을 사용할 수 있도록 컨텍스트 생성
const gl = canvas.getContext("webgl");

if(!gl){
    alert("WebGL을 지원하지 않는 브라우저입니다.")
}

// vertex Shader
const vertexShaderSource = `
    attribute vec2 a_position;

    void main(){
        gl_Position = vec4(a_position, 0.0, 1.0);
        gl_PointSize = 12.0;
    }
`;

// fragment Shader
const fragmentShaderSource= `
    precision mediump float;

    void main(){
        gl_FragColor = vec4(1.0, 1.0, 1.0, 1.0);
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
    0.0, 0.0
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
    gl.drawArrays(gl.POINTS, 0, 1);
}

// 화면 크기가 변경될 때 Canvas 크기도 변경
window.addEventListener("resize", resizeCanvas);

// 초기 화면 출력
resizeCanvas();