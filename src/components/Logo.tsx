import logo from '../assets/logo-navy.svg'
export default function Logo({ size = 120 }: { size?: number }) {
  return <img src={logo} width={size} height={size} alt="DeepLife Performance" className="logo" />
}
