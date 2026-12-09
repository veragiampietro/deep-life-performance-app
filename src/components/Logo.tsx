import logo from '../assets/logo-white.svg'
export default function Logo({ size = 120 }: { size?: number }) {
  return <img src={logo} width={size} height={size} alt="Deep Life Performance" />
}
