function CategoryFilter({ selected, setSelected }) {
  const categories = [
    "All",
    "Prophets",
    "Seerah",
    "Sahaba",
    "Islamic Values"
  ];

  return (
    <div className="flex gap-2 min-w-max">
      {categories.map((cat) => (
        <button
          key={cat}
          onClick={() => setSelected(cat)}
          className={`px-5 py-2.5 min-h-[44px] rounded-full font-bold text-sm transition-all duration-300 active:scale-95 ${
            selected === cat
              ? "bg-[var(--green)] text-white "
              : "bg-[#FFFDF4] text-[#10332F] hover:bg-[#F3E5C8] border-2 border-[#B5442C]/35"
          }`}
        >
          {cat}
        </button>
      ))}
    </div>
  );
}

export default CategoryFilter;