const stats = [
  { value: "2017", label: "Gegründet" },
  { value: "125+", label: "Mitglieder" },
  { value: "24/7", label: "Server Online" },
  { value: "#1", label: "DE Squad Community" },
];

export default function StatsBar() {
  return (
    <section className="border-y border-[#2A2D2B] bg-[#0D0F0E]">
      <div className="max-w-7xl mx-auto px-6 py-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-0 md:divide-x md:divide-[#2A2D2B]">
          {stats.map((stat) => (
            <div key={stat.label} className="flex flex-col items-center md:items-start md:px-10 first:md:pl-0 last:md:pr-0">
              <span
                className="text-3xl md:text-4xl font-black uppercase text-[#FFC40B] leading-none"
                style={{ fontFamily: "var(--font-barlow), 'Arial Narrow', sans-serif", fontWeight: 900 }}
              >
                {stat.value}
              </span>
              <span
                className="text-xs uppercase tracking-widest text-[#7A7872] mt-1 font-semibold"
                style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 600 }}
              >
                {stat.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
