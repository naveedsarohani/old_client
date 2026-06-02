const ReportIcon = ({ width = 10, height = 13, color = "currentColor", ...props }) => (
  <svg 
    viewBox="0 0 10 13" 
    width={width} 
    height={height} 
    fill="none" 
    xmlns="http://www.w3.org/2000/svg"
    {...props}
  >
    <path 
      d="M9.5,3.5v8c0,0.398 -0.158,0.779 -0.439,1.061c-0.281,0.281 -0.663,0.439 -1.061,0.439h-6c-0.398,0 -0.779,-0.158 -1.061,-0.439c-0.281,-0.282 -0.439,-0.663 -0.439,-1.061v-10c0,-0.398 0.158,-0.78 0.439,-1.061c0.282,-0.281 0.663,-0.439 1.061,-0.439h4l3.5,3.5zM6.5,1v2.5h2.5M3,7h4M3,9h4" 
      stroke={color} 
      strokeLinecap="round" 
      strokeLinejoin="round"
    />
  </svg>
);

export default ReportIcon;