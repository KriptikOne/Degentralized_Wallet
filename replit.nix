{pkgs}: {
  deps = [
    pkgs.pkg-config
    pkgs.udev
    pkgs.postgresql
    pkgs.jq
    pkgs.unzip
  ];
}
