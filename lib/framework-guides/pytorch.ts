import type { FrameworkGuide } from "./types";

export const PYTORCH: FrameworkGuide = {
  slug: "pytorch",
  published: "2026-12-29",
  label: "PyTorch",
  kind: "project",
  languages: ["Python"],
  repos: [
    "github/huggingface/transformers",
    "github/huggingface/diffusers",
    "github/vllm-project/vllm",
    "github/Comfy-Org/ComfyUI",
    "github/hiyouga/LlamaFactory",
  ],
  frameworkRepo: "github/pytorch/pytorch",
  intro:
    "An agent often runs on a machine with no GPU. Say which tests pass on a CPU, which need CUDA or downloaded weights, and which PyTorch build to install, so it doesn't read a missing GPU as a bug.",
  commands: [
    {
      cmd: 'python -c "import torch; print(torch.cuda.is_available())"',
      note: "whether this machine can run the GPU tests at all",
    },
    { cmd: "pytest tests/test_model.py::test_forward", note: "one test; name a fast one that runs on a CPU" },
    {
      cmd: "torchrun --standalone --nproc-per-node=2 train.py",
      note: "distributed training on one machine; one process per GPU",
    },
  ],
  layout: [
    "The install command with its `--index-url`: CPU and CUDA builds of PyTorch come from different indexes.",
    "Where models, training loops and configs live, and which config is small enough for a smoke test.",
    "Where checkpoints and datasets are stored, their size, and whether a test downloads them.",
  ],
  rules: [
    "Take the device from an argument or config; a hard-coded `.cuda()` fails on a CPU machine.",
    "Call `model.eval()` before evaluating and `model.train()` before training again. `torch.no_grad()` does neither.",
    "Save `state_dict()`, not the whole model. Since 2.6 `torch.load` defaults to `weights_only=True`; don't turn it off for a file you didn't make.",
    "Seed with `torch.manual_seed()`, and compare floats with a tolerance: results can differ between CPU and GPU even with the same seed.",
  ],
  sources: [
    "https://pytorch.org/get-started/locally/",
    "https://docs.pytorch.org/docs/stable/notes/cuda.html",
    "https://docs.pytorch.org/docs/stable/notes/autograd.html",
    "https://docs.pytorch.org/docs/stable/notes/serialization.html",
    "https://docs.pytorch.org/docs/stable/notes/randomness.html",
    "https://docs.pytorch.org/docs/stable/distributed/elastic/run.html",
    "https://docs.pytest.org/en/stable/how-to/usage.html",
  ],
  related: ["python"],
};
