const PlusIcon = ({ width = 12, height = 12, color = "currentColor", ...props }) => (
  <svg 
    viewBox="0 0 12 12" 
    width={width} 
    height={height} 
    fill="none" 
    xmlns="http://www.w3.org/2000/svg"
    {...props}
  >
    <path 
      d="M6,1v10M1,6h10" 
      stroke={color} 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round"
    />
  </svg>
);

export default PlusIcon;