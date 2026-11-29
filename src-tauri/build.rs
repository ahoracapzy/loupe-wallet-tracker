fn main() {
    // Compile the C++ calculation engine (native/engine) straight into
    // this Rust binary. No separate install step, no system package —
    // whoever builds the Rust app automatically builds the C++ engine too.
    cc::Build::new()
        .cpp(true)
        .std("c++17")
        .include("../native/engine/include")
        .file("../native/engine/src/engine.cpp")
        .warnings(true)
        .compile("loupe_engine");

    println!("cargo:rerun-if-changed=../native/engine/src/engine.cpp");
    println!("cargo:rerun-if-changed=../native/engine/include/loupe_engine.h");

    tauri_build::build();
}
