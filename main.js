const canvas = document.getElementById("glCanvas");

// WebGL을 사용할 수 있도록 컨텍스트 생성
const gl = canvas.getContext("webgl");

if(!gl){
    alert("WebGL을 지원하지 않는 브라우저입니다.")
}

// Canvas 크기를 브라우저 화면에 맞춤
function resizeCanvas(){
    canvas.width = window.innerWidth;
    canvas.heigth = window.innerHeight;

    // WebGL이 그릴 화면 영역 설정
    gl.viewport(0, 0, canvas.width, canvas.heigth);
}

// 화면 크기가 변결될 때 Canvas 크기도 변경
window.addEventListener("resize", resizeCanvas);

resizeCanvas();

// 배경색 설정 (RGBA)
gl.clearColor(0.02, 0.02, 0.08, 1.0);

// 화면을 배경색으로 초기화
gl.clear(gl.COLOR_BUFFER_BIT);